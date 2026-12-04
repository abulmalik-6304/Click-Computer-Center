// src/app/api/admin/settings/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import {
  getCourseSettings,
  updateCourseSettings,
} from "@/lib/course-settings";

export const dynamic = "force-dynamic";

async function isAdmin() {
  const session = await getServerSession(authOptions);
  if (!session) return false;
  const role = normalizeRole((session.user as any)?.role);
  return role === "owner" || role === "manager";
}

// ✅ GET — የአሁኑ ቅንብሮች
export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  try {
    const settings = await getCourseSettings();
    return NextResponse.json({ settings });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// ✅ PATCH — ቅንብሮችን ማስተካከል
export async function PATCH(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  try {
    const body = await req.json();
    const result = await updateCourseSettings({
      minWithdrawalAmount: body.minWithdrawalAmount,
      defaultRevenueSharePercent: body.defaultRevenueSharePercent,
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
