// src/app/api/admin/withdrawals/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import {
  ensureInstructorsSheet,
  ensureWithdrawalsSheet,
  INSTRUCTORS_SHEET,
} from "@/lib/web-courses";
import { invalidateSheetCache } from "@/lib/google-sheets";
import {
  createNotification,
  notifyWithdrawalRequest,
} from "@/lib/notifications";

export const dynamic = "force-dynamic";

async function isAdmin() {
  const session = await getServerSession(authOptions);
  if (!session) return false;
  const role = normalizeRole((session.user as any)?.role);
  return role === "owner" || role === "manager";
}

// ✅ GET — ሁሉንም ጥያቄዎች
export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  try {
    const wSheet = await ensureWithdrawalsSheet();
    const rows = await wSheet.getRows();
    const data = rows
      .map((r) => r.toObject() as any)
      .map((o) => ({
        withdrawalId: String(o.Withdrawal_ID || ""),
        instructorId: String(o.Instructor_ID || ""),
        instructorName: String(o.Instructor_Name || ""),
        amount: Number(o.Amount || 0),
        status: String(o.Status || "pending"),
        adminNote: String(o.Admin_Note || ""),
        requestedAt: String(o.Requested_At || ""),
        processedAt: String(o.Processed_At || ""),
        receiptUrl: String(o.Receipt_URL || ""),
        receiptNumber: String(o.Receipt_Number || ""),
        bankName: String(o.Bank_Name || ""),
        accountName: String(o.Account_Name || ""),
        accountNumber: String(o.Account_Number || ""),
      }))
      .sort((a, b) =>
        String(b.requestedAt).localeCompare(String(a.requestedAt))
      );

    const stats = {
      total: data.length,
      pending: data.filter((d) => d.status === "pending").length,
      approved: data.filter((d) => d.status === "approved").length,
      rejected: data.filter((d) => d.status === "rejected").length,
      totalPendingAmount: data
        .filter((d) => d.status === "pending")
        .reduce((s, d) => s + d.amount, 0),
      totalApprovedAmount: data
        .filter((d) => d.status === "approved")
        .reduce((s, d) => s + d.amount, 0),
    };

    return NextResponse.json({ data, stats });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// ✅ PATCH — ማጽደቅ/መመለስ
export async function PATCH(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  try {
    const body = await req.json();
    const withdrawalId = String(body.withdrawalId || "").trim();
    const action = String(body.action || "").toLowerCase();
    const receiptNumber = String(body.receiptNumber || "").trim();
    const receiptUrl = String(body.receiptUrl || "").trim();
    const adminNote = String(body.adminNote || "").trim();

    if (!withdrawalId || !["approve", "reject"].includes(action)) {
      return NextResponse.json(
        { error: "withdrawalId and action (approve/reject) required" },
        { status: 400 }
      );
    }

    const wSheet = await ensureWithdrawalsSheet();
    const wRows = await wSheet.getRows();
    const wRow = wRows.find(
      (r) => String(r.get("Withdrawal_ID")) === withdrawalId
    );
    if (!wRow) {
      return NextResponse.json(
        { error: "Withdrawal not found" },
        { status: 404 }
      );
    }

    const instructorId = String(wRow.get("Instructor_ID") || "");
    const amount = Number(wRow.get("Amount") || 0);
    const now = new Date().toISOString();

    // ✅ 1. የአሰልጣኝ ሂሳብ አስተካክል
    const instSheet = await ensureInstructorsSheet();
    const instRows = await instSheet.getRows();
    const instRow = instRows.find(
      (r) => String(r.get("Instructor_ID")) === instructorId
    );
    if (!instRow) {
      return NextResponse.json(
        { error: "Instructor not found" },
        { status: 404 }
      );
    }

    const currentPending = Number(
      instRow.get("Pending_Withdrawal_Amount") || 0
    );
    const currentWithdrawn = Number(
      instRow.get("Balance_Withdrawn") || 0
    );
    const currentEarned = Number(instRow.get("Balance_Earned") || 0);

    if (action === "approve") {
      // ✅ 1.1 Pending ቀንስ
      instRow.set(
        "Pending_Withdrawal_Amount",
        String(Math.max(0, currentPending - amount))
      );
      // ✅ 1.2 Withdrawn ጨምር
      instRow.set(
        "Balance_Withdrawn",
        String(currentWithdrawn + amount)
      );
      // ✅ 1.3 Withdrawal Status
      instRow.set("Withdrawal_Status", "approved");

      // ✅ 1.4 ደረሰኝ አስቀምጥ
      wRow.set("Status", "approved");
      wRow.set("Admin_Note", adminNote);
      wRow.set("Processed_At", now);
      wRow.set("Receipt_Number", receiptNumber);
      wRow.set("Receipt_URL", receiptUrl);

      // ✅ 1.5 ማሳወቂያ ላክ
      await notifyWithdrawalRequest({
        instructorEmail: String(instRow.get("Email") || ""),
        amount,
        status: "approved",
      });
    } else {
      // ✅ 2. ውድቅ → ገንዘቡ ወደ Balance_Earned ተመልሷል
      instRow.set(
        "Pending_Withdrawal_Amount",
        String(Math.max(0, currentPending - amount))
      );
      instRow.set("Balance_Earned", String(currentEarned + amount));
      instRow.set("Withdrawal_Status", "rejected");

      wRow.set("Status", "rejected");
      wRow.set("Admin_Note", adminNote);
      wRow.set("Processed_At", now);

      await notifyWithdrawalRequest({
        instructorEmail: String(instRow.get("Email") || ""),
        amount,
        status: "rejected",
      });
    }

    await wRow.save();
    await instRow.save();
    invalidateSheetCache(INSTRUCTORS_SHEET);

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
