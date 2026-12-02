// src/app/api/client/instructor/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerClientSession } from "@/lib/client-auth";
import {
  ensureInstructorsSheet,
  ensureEnrollmentsSheet,
  ensureWebCoursesSheet,
  INSTRUCTORS_SHEET,
} from "@/lib/web-courses";
import { invalidateSheetCache } from "@/lib/google-sheets";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerClientSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  try {
    const instSheet = await ensureInstructorsSheet();
    const instRows = await instSheet.getRows();
    const emailLc = String(session.email || "").toLowerCase().trim();

    const row = instRows.find(
      (r) => String(r.get("Email") || "").toLowerCase().trim() === emailLc
    );

    if (!row) {
      return NextResponse.json({
        authenticated: true,
        instructor: null,
        courses: [],
        students: [],
      });
    }

    const o = row.toObject() as any;
    const instructorId = String(o.Instructor_ID || "");
    const status = String(o.Status || "pending_approval").toLowerCase();
    const assignedCourseIds = String(o.Assigned_Course_IDs || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const instructor = {
      instructorId,
      fullName: String(o.Full_Name || session.fullName || ""),
      email: String(o.Email || session.email || ""),
      phone: String(o.Phone || ""),
      photoUrl: String(o.Photo_URL || ""),
      specialization: String(o.Specialization || ""),
      revenueShareMode:
        String(o.Revenue_Share_Mode || "") === "independent_50_50"
          ? "independent_50_50"
          : "internal",
      canGrade: String(o.Can_Grade || "TRUE").toUpperCase() === "TRUE",
      status,
      assignedCourseIds,
      balanceEarned: Number(o.Balance_Earned || 0),
      balanceWithdrawn: Number(o.Balance_Withdrawn || 0),
      pendingWithdrawalAmount: Number(o.Pending_Withdrawal_Amount || 0),
      withdrawalStatus: String(o.Withdrawal_Status || "none"),
    };

    if (status !== "active") {
      return NextResponse.json({
        authenticated: true,
        instructor,
        courses: [],
        students: [],
      });
    }

    const [cSheet, eSheet] = await Promise.all([
      ensureWebCoursesSheet(),
      ensureEnrollmentsSheet(),
    ]);
    const [cRows, eRows] = await Promise.all([
      cSheet.getRows(),
      eSheet.getRows(),
    ]);

    const courses = cRows
      .map((r) => {
        const co = r.toObject() as any;
        return {
          id: String(co.Course_ID || ""),
          titleAm: String(co.Title_Am || ""),
          titleEn: String(co.Title_En || ""),
          fee: Number(co.Fee || 0),
          durationAm: String(co.Duration_Am || ""),
          durationEn: String(co.Duration_En || ""),
        };
      })
      .filter((c) => c.id && assignedCourseIds.includes(c.id));

    const students = eRows
      .map((r) => {
        const eo = r.toObject() as any;
        return {
          enrollmentId: String(eo.Enrollment_ID || ""),
          studentName: String(eo.Student_Name || ""),
          phone: String(eo.Phone || ""),
          courseId: String(eo.Course_ID || ""),
          courseTitle: String(eo.Course_Title || ""),
          enrollmentStatus: String(eo.Enrollment_Status || "pending"),
          isExpired: String(eo.Is_Expired || "FALSE").toUpperCase() === "TRUE",
          instructorId: String(eo.Instructor_ID || ""),
          selectedInstructorId: String(eo.Selected_Instructor_ID || ""),
          instructorShareEarned: Number(eo.Instructor_Share_Earned || 0),
          paidAmount: Number(eo.Paid_Amount || 0),
          score: String(eo.Score || ""),
          grade: String(eo.Grade || ""),
          certificateStatus: String(eo.Certificate_Status || "pending"),
          certificateId: String(eo.Certificate_ID || ""),
        };
      })
      .filter(
        (s) =>
          (assignedCourseIds.includes(s.courseId) ||
            s.instructorId === instructorId ||
            s.selectedInstructorId === instructorId) &&
          s.enrollmentStatus !== "completed" &&
          !s.isExpired
      );

    return NextResponse.json({
      authenticated: true,
      instructor,
      courses,
      students,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerClientSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const sheet = await ensureInstructorsSheet();
    const rows = await sheet.getRows();
    const emailLc = String(session.email || "").toLowerCase().trim();
    const existing = rows.find(
      (r) => String(r.get("Email") || "").toLowerCase().trim() === emailLc
    );

    const now = new Date().toISOString();

    if (existing) {
      if (body.fullName !== undefined) existing.set("Full_Name", String(body.fullName).trim());
      if (body.phone !== undefined) existing.set("Phone", String(body.phone).trim());
      if (body.photoUrl !== undefined) existing.set("Photo_URL", String(body.photoUrl).trim());
      if (body.specialization !== undefined)
        existing.set("Specialization", String(body.specialization).trim());
      if (body.revenueShareMode !== undefined)
        existing.set(
          "Revenue_Share_Mode",
          body.revenueShareMode === "independent_50_50"
            ? "independent_50_50"
            : "internal"
        );
      existing.set("Updated_At", now);
      await existing.save();
      invalidateSheetCache(INSTRUCTORS_SHEET);
      return NextResponse.json({ ok: true, updated: true });
    }

    const maxNum = rows.reduce((max, r) => {
      const id = String(r.get("Instructor_ID") || "");
      const n = Number(id.replace("INST-", ""));
      return isNaN(n) ? max : Math.max(max, n);
    }, 0);
    const instructorId = `INST-${String(maxNum + 1).padStart(3, "0")}`;

    await sheet.addRow({
      Instructor_ID: instructorId,
      Full_Name: String(body.fullName || session.fullName || "").trim(),
      Email: emailLc,
      Phone: String(body.phone || session.phone || "").trim(),
      Password_Hash: "CLIENT_ACCOUNT_AUTH",
      Specialization: String(body.specialization || "").trim(),
      Assigned_Course_IDs: "",
      Can_Grade: "TRUE",
      Status: "pending_approval",
      Revenue_Share_Mode:
        body.revenueShareMode === "independent_50_50"
          ? "independent_50_50"
          : "internal",
      Photo_URL: String(body.photoUrl || "").trim(),
      Balance_Earned: 0,
      Balance_Withdrawn: 0,
      Pending_Withdrawal_Amount: 0,
      Withdrawal_Status: "none",
      Created_At: now,
      Updated_At: now,
    });

    invalidateSheetCache(INSTRUCTORS_SHEET);
    return NextResponse.json({ ok: true, instructorId });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
