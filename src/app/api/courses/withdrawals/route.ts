// src/app/api/courses/withdrawals/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  ensureEnrollmentsSheet,
  ensureInstructorsSheet,
  ensureWithdrawalsSheet,
  INSTRUCTORS_SHEET,
} from "@/lib/web-courses";
import { invalidateSheetCache } from "@/lib/google-sheets";
import { getCourseSettings } from "@/lib/course-settings";
import { createNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";

async function resolveInstructor(email: string) {
  const sheet = await ensureInstructorsSheet();
  const rows = await sheet.getRows();
  const row = rows.find(
    (r) =>
      String(r.get("Email") || "").toLowerCase().trim() ===
      email.toLowerCase().trim()
  );
  if (!row) return null;
  const status = String(row.get("Status") || "").toLowerCase();
  if (status !== "active" && status !== "approved") return null;
  return row;
}

// ✅ POST — Withdrawal ጥያቄ ፍጠር
export async function POST(req: NextRequest) {
  try {
    // ✅ 1. Session
    const session = await getServerSession(authOptions);
    let email = session?.user?.email?.toLowerCase().trim() || "";
    if (!email) {
      const cookieEmail = req.cookies.get("client_email")?.value || "";
      const clientAuth = req.cookies.get("client_auth")?.value || "";
      if (clientAuth && cookieEmail) email = cookieEmail.toLowerCase().trim();
    }
    if (!email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // ✅ 2. Instructor
    const instRow = await resolveInstructor(email);
    if (!instRow) {
      return NextResponse.json(
        { error: "Not an active instructor" },
        { status: 403 }
      );
    }

    const instObj = instRow.toObject() as any;
    const mode = String(instObj.Revenue_Share_Mode || "internal").toLowerCase();
    if (mode !== "independent_50_50") {
      return NextResponse.json(
        { error: "Only 50/50 instructors can withdraw" },
        { status: 403 }
      );
    }

    const balanceEarned = Number(instObj.Balance_Earned || 0);
    const balanceWithdrawn = Number(instObj.Balance_Withdrawn || 0);
    const pendingAmount = Number(instObj.Pending_Withdrawal_Amount || 0);
    const available = balanceEarned - balanceWithdrawn - pendingAmount;

    const settings = await getCourseSettings();
    const minAmount = settings.minWithdrawalAmount;

    const body = await req.json();
    const amount = Number(body.amount || 0);

    if (amount < minAmount) {
      return NextResponse.json(
        { error: `ዝቅተኛው የማውጣት መጠን ${minAmount} ETB ነው` },
        { status: 400 }
      );
    }
    if (amount > available) {
      return NextResponse.json(
        { error: `በቂ ቀሪ ሂሳብ የለም። ያለዎት: ${available} ETB` },
        { status: 400 }
      );
    }

    // ✅ ወሳኝ ማስተካከያ: ያላጠናቀቁ ተማሪዎች ካሉ ሙሉ ባላንስ ማውጣት አይቻልም
    const enrSheet = await ensureEnrollmentsSheet();
    const enrRows = await enrSheet.getRows();
    const instructorId = String(instObj.Instructor_ID || "");

    // ✅ ያልተጠናቀቁ ተማሪዎች (ክፍያ የከፈሉ ግን ያላጠናቀቁ)
    const incompleteStudents = enrRows
      .map((r) => r.toObject() as any)
      .filter((e) => {
        const eInstId =
          String(e.Selected_Instructor_ID || "").trim() ||
          String(e.Instructor_ID || "").trim();
        if (eInstId !== instructorId) return false;

        // ✅ የተከፈለ ክፍያ ያለው
        const paid = Number(e.Paid_Amount || 0);
        if (paid <= 0) return false;

        // ✅ ያልተጠናቀቀ (completed/approved ካልሆነ)
        const status = String(e.Enrollment_Status || "").toLowerCase();
        return !["completed", "approved", "enrolled", "active"].includes(status);
      });

    // ✅ ያላጠናቀቁ ተማሪዎች ካሉ ሙሉ መጠን መውሰድ አይቻልም
    if (incompleteStudents.length > 0 && amount >= available) {
      return NextResponse.json(
        {
          error: `ያላጠናቀቁ ${incompleteStudents.length} ተማሪዎች አሉ። ሙሉ ባላንስ ማውጣት አይቻልም። እባክዎ ተማሪዎቹ እንዲጨርሱ ያድርጉ ወይም ከፊል ያውጡ።`,
        },
        { status: 400 }
      );
    }

    // ✅ 3. Withdrawal ፍጠር
    const wSheet = await ensureWithdrawalsSheet();
    const wRows = await wSheet.getRows();
    const id = `WD-${Date.now()}`;
    const now = new Date().toISOString();

    await wSheet.addRow({
      Withdrawal_ID: id,
      Instructor_ID: String(instObj.Instructor_ID || ""),
      Instructor_Name: String(instObj.Full_Name || ""),
      Amount: String(amount),
      Status: "pending",
      Admin_Note: "",
      Requested_At: now,
      Processed_At: "",
      Receipt_URL: "",
      Receipt_Number: "",
      Bank_Name: String(instObj.Bank_Name || ""),
      Account_Name: String(instObj.Account_Name || ""),
      Account_Number: String(instObj.Account_Number || ""),
    });

    // ✅ 4. Balance_Earned ቀንስ → Pending_Withdrawal_Amount ጨምር
    instRow.set("Pending_Withdrawal_Amount", String(pendingAmount + amount));
    instRow.set("Withdrawal_Status", "pending");
    instRow.set("Updated_At", now);
    await instRow.save();
    invalidateSheetCache(INSTRUCTORS_SHEET);

    // ✅ 5. ለአድሚን ማሳወቂያ
    await createNotification({
      recipientEmail: "admin",
      type: "withdrawal",
      title: "💸 አዲስ የማውጣት ጥያቄ",
      titleEn: "💸 New withdrawal request",
      message: `${instObj.Full_Name} የ ${amount.toLocaleString()} ETB ማውጣት ጠይቋል።`,
      messageEn: `${instObj.Full_Name} requested ${amount.toLocaleString()} ETB withdrawal.`,
      link: "/admin/withdrawals",
      targetRole: "admin",
    });

    return NextResponse.json({
      ok: true,
      withdrawalId: id,
      amount,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// ✅ GET — የአሰልጣኙ የማውጣት ታሪክ
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    let email = session?.user?.email?.toLowerCase().trim() || "";
    if (!email) {
      const cookieEmail = req.cookies.get("client_email")?.value || "";
      const clientAuth = req.cookies.get("client_auth")?.value || "";
      if (clientAuth && cookieEmail) email = cookieEmail.toLowerCase().trim();
    }
    if (!email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const instRow = await resolveInstructor(email);
    if (!instRow) {
      return NextResponse.json({ data: [] });
    }
    const instructorId = String(instRow.get("Instructor_ID") || "");

    const wSheet = await ensureWithdrawalsSheet();
    const wRows = await wSheet.getRows();
    const data = wRows
      .map((r) => r.toObject() as any)
      .filter((o) => String(o.Instructor_ID || "") === instructorId)
      .map((o) => ({
        withdrawalId: String(o.Withdrawal_ID || ""),
        amount: Number(o.Amount || 0),
        status: String(o.Status || "pending"),
        adminNote: String(o.Admin_Note || ""),
        requestedAt: String(o.Requested_At || ""),
        processedAt: String(o.Processed_At || ""),
        receiptUrl: String(o.Receipt_URL || ""),
        receiptNumber: String(o.Receipt_Number || ""),
      }))
      .sort((a, b) =>
        String(b.requestedAt).localeCompare(String(a.requestedAt))
      );

    return NextResponse.json({ data });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
