// src/app/api/admin/instructors/revoke/route.ts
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
  return role === "owner";
}

// ✅ PATCH — ፈቃድ ማንሳት (revoke)
export async function PATCH(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { error: "Owner only" },
      { status: 403 }
    );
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

    row.set("Status", "revoked");
    row.set("Updated_At", new Date().toISOString());
    await row.save();
    invalidateSheetCache(INSTRUCTORS_SHEET);

    return NextResponse.json({ ok: true, status: "revoked" });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// ✅ DELETE — ሙሉ በሙሉ ሰርዝ
export async function DELETE(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { error: "Owner only" },
      { status: 403 }
    );
  }
  try {
    const { searchParams } = new URL(req.url);
    const instructorId = searchParams.get("instructorId");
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

    await row.delete();
    invalidateSheetCache(INSTRUCTORS_SHEET);

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
