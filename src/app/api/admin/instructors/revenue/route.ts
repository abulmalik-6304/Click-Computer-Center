// src/app/api/admin/instructors/revenue/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import {
  ensureInstructorsSheet,
  INSTRUCTORS_SHEET,
} from "@/lib/web-courses";
import { invalidateSheetCache } from "@/lib/google-sheets";

export const dynamic = "force-dynamic";

async function isAdmin() {
  const session = await getServerSession(authOptions);
  if (!session) return false;
  const role = normalizeRole((session.user as any)?.role);
  return role === "owner" || role === "manager";
}

// ✅ GET — የየአሰልጣኝ የ % ዝርዝር
export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  try {
    const sheet = await ensureInstructorsSheet();
    const rows = await sheet.getRows();
    const data = rows.map((r) => {
      const o = r.toObject() as any;
      return {
        instructorId: String(o.Instructor_ID || ""),
        fullName: String(o.Full_Name || ""),
        email: String(o.Email || ""),
        revenueShareMode: String(o.Revenue_Share_Mode || "internal"),
        revenueSharePercent: Number(o.Revenue_Share_Percent || 50),
        balanceEarned: Number(o.Balance_Earned || 0),
        balanceWithdrawn: Number(o.Balance_Withdrawn || 0),
        pendingWithdrawalAmount: Number(
          o.Pending_Withdrawal_Amount || 0
        ),
        withdrawalStatus: String(o.Withdrawal_Status || "none"),
      };
    });
    return NextResponse.json({ data });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// ✅ PATCH — የ % ማስተካከል
export async function PATCH(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  try {
    const body = await req.json();
    const instructorId = String(body.instructorId || "").trim();
    if (!instructorId) {
      return NextResponse.json(
        { error: "instructorId required" },
        { status: 400 }
      );
    }

    const sheet = await ensureInstructorsSheet();
    const rows = await sheet.getRows();
    const row = rows.find(
      (r) => String(r.get("Instructor_ID")) === instructorId
    );
    if (!row) {
      return NextResponse.json(
        { error: "Instructor not found" },
        { status: 404 }
      );
    }

    if (body.revenueShareMode !== undefined) {
      row.set(
        "Revenue_Share_Mode",
        body.revenueShareMode === "independent_50_50"
          ? "independent_50_50"
          : "internal"
      );
    }
    if (body.revenueSharePercent !== undefined) {
      const pct = Math.max(0, Math.min(100, Number(body.revenueSharePercent)));
      row.set("Revenue_Share_Percent", String(pct));
    }
    row.set("Updated_At", new Date().toISOString());
    await row.save();
    invalidateSheetCache(INSTRUCTORS_SHEET);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
