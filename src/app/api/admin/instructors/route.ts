// src/app/api/admin/instructors/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import {
  ensureInstructorsSheet,
  INSTRUCTORS_SHEET,
} from "@/lib/web-courses";
import { getSheet, SHEETS, invalidateSheetCache } from "@/lib/google-sheets";
import bcrypt from "bcryptjs";

export const dynamic = "force-dynamic";

function isAdmin(session: any) {
  const role = normalizeRole(session?.user?.role);
  return role === "owner" || role === "manager";
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isAdmin(session))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const sheet = await ensureInstructorsSheet();
    const rows = await sheet.getRows();
    const instructors = rows.map((r) => {
      const o = r.toObject() as any;
      return {
        instructorId: String(o.Instructor_ID || ""),
        fullName: String(o.Full_Name || ""),
        email: String(o.Email || ""),
        phone: String(o.Phone || ""),
        specialization: String(o.Specialization || ""),
        assignedCourseIds: String(o.Assigned_Course_IDs || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        canGrade: String(o.Can_Grade || "TRUE").toUpperCase() === "TRUE",
        status: String(o.Status || "active").toLowerCase(),
        createdAt: String(o.Created_At || ""),
      };
    });
    return NextResponse.json({ instructors });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isAdmin(session))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const password = String(body.password || "").trim();

    if (!fullName || !email || !password) {
      return NextResponse.json(
        { error: "Name, email and password are required" },
        { status: 400 }
      );
    }

    const sheet = await ensureInstructorsSheet();
    const rows = await sheet.getRows();
    if (
      rows.some(
        (r) => String(r.get("Email") || "").toLowerCase().trim() === email
      )
    ) {
      return NextResponse.json(
        { error: "Instructor email already exists" },
        { status: 400 }
      );
    }

    const maxNum = rows.reduce((max, r) => {
      const id = String(r.get("Instructor_ID") || "");
      const n = Number(id.replace("INST-", ""));
      return isNaN(n) ? max : Math.max(max, n);
    }, 0);
    const instructorId = `INST-${String(maxNum + 1).padStart(3, "0")}`;
    const hash = await bcrypt.hash(password, 10);
    const assignedIds = Array.isArray(body.assignedCourseIds)
      ? body.assignedCourseIds.join(",")
      : String(body.assignedCourseIds || "");

    const now = new Date().toISOString();
    await sheet.addRow({
      Instructor_ID: instructorId,
      Full_Name: fullName,
      Email: email,
      Phone: phone,
      Password_Hash: hash,
      Specialization: String(body.specialization || "").trim(),
      Assigned_Course_IDs: assignedIds,
      Can_Grade: body.canGrade === false ? "FALSE" : "TRUE",
      Status: "active",
      Created_At: now,
      Updated_At: now,
    });
    invalidateSheetCache(INSTRUCTORS_SHEET);

    // አሰልጣኙ በ /login እንዲገባ User_Access_TBL ውስጥም ይጨመራል
    try {
      const usersSheet = await getSheet(SHEETS.USERS);
      const userRows = await usersSheet.getRows();
      const existingUser = userRows.find(
        (r) => String(r.get("User_Email") || "").toLowerCase().trim() === email
      );
      if (!existingUser) {
        await usersSheet.addRow({
          User_Name: fullName,
          User_Email: email,
          Password: hash,
          Role: "instructor",
          Status: "Active",
        });
        invalidateSheetCache(SHEETS.USERS);
      }
    } catch {}

    return NextResponse.json({ ok: true, instructorId });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isAdmin(session))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    const instructorId = String(body.instructorId || "").trim();
    if (!instructorId) {
      return NextResponse.json(
        { error: "Instructor ID required" },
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

    if (body.fullName !== undefined) row.set("Full_Name", body.fullName);
    if (body.phone !== undefined) row.set("Phone", body.phone);
    if (body.specialization !== undefined)
      row.set("Specialization", body.specialization);
    if (body.assignedCourseIds !== undefined) {
      row.set(
        "Assigned_Course_IDs",
        Array.isArray(body.assignedCourseIds)
          ? body.assignedCourseIds.join(",")
          : String(body.assignedCourseIds)
      );
    }
    if (body.canGrade !== undefined) {
      row.set("Can_Grade", body.canGrade ? "TRUE" : "FALSE");
    }
    if (body.status !== undefined) {
      row.set("Status", body.status);
      // User_Access_TBL ላይ ያለውን Status አብሮ ያስተካክላል (Block / Activate)
      try {
        const email = String(row.get("Email") || "").toLowerCase().trim();
        const usersSheet = await getSheet(SHEETS.USERS);
        const userRows = await usersSheet.getRows();
        const uRow = userRows.find(
          (r) => String(r.get("User_Email") || "").toLowerCase().trim() === email
        );
        if (uRow) {
          uRow.set(
            "Status",
            body.status === "blocked" ? "Blocked" : "Active"
          );
          await uRow.save();
          invalidateSheetCache(SHEETS.USERS);
        }
      } catch {}
    }

    row.set("Updated_At", new Date().toISOString());
    await row.save();
    invalidateSheetCache(INSTRUCTORS_SHEET);

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
