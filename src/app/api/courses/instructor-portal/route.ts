// src/app/api/courses/instructor-portal/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import {
  ensureInstructorsSheet,
  ensureEnrollmentsSheet,
} from "@/lib/web-courses";
import { invalidateSheetCache } from "@/lib/google-sheets";
import { notifyInstructorApproved } from "@/lib/notifications";

export const dynamic = "force-dynamic";

// ✅ Cookie ወይም NextAuth session
async function resolveEmail(req: NextRequest): Promise<string> {
  const session = await getServerSession(authOptions);
  if (session?.user?.email) return session.user.email.toLowerCase().trim();
  const cookieEmail = req.cookies.get("client_email")?.value || "";
  const clientAuth = req.cookies.get("client_auth")?.value || "";
  if (clientAuth && cookieEmail) return cookieEmail.toLowerCase().trim();
  return "";
}

// ✅ GET — የአሰልጣኝ ዳታ (ዳሽቦርድ ላይ ለማሳየት)
export async function GET(req: NextRequest) {
  try {
    const email = await resolveEmail(req);
    if (!email) {
      return NextResponse.json(
        { ok: false, error: "Not authenticated" },
        { status: 401 }
      );
    }

    const instSheet = await ensureInstructorsSheet();
    const instRows = await instSheet.getRows();
    const instRow = instRows.find(
      (r) => String(r.get("Email") || "").toLowerCase().trim() === email
    );
    if (!instRow) {
      return NextResponse.json({ ok: false, instructor: null });
    }

    const o = instRow.toObject() as any;
    const status = String(o.Status || "").toLowerCase();
    const instructor = {
      instructorId: String(o.Instructor_ID || ""),
      fullName: String(o.Full_Name || ""),
      email: String(o.Email || ""),
      phone: String(o.Phone || ""),
      specialization: String(o.Specialization || ""),
      assignedCourseIds: String(o.Assigned_Course_IDs || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      assignedBatchIds: String(o.Assigned_Batch_IDs || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      canGrade:
        String(o.Can_Grade || "TRUE").toUpperCase() === "TRUE",
      status,
      photoUrl: String(o.Photo_URL || ""),
      bankName: String(o.Bank_Name || ""),
      accountName: String(o.Account_Name || ""),
      accountNumber: String(o.Account_Number || ""),
    };

    // ✅ የአሰልጣኙ ተማሪዎች (የተመደቡት ኮርሶች/ባቾች ብቻ)
    const enrSheet = await ensureEnrollmentsSheet();
    const enrRows = await enrSheet.getRows();
    const courseSet = new Set(instructor.assignedCourseIds);
    const batchSet = new Set(instructor.assignedBatchIds);
    const students = enrRows
      .map((r) => r.toObject() as any)
      .filter((e) => {
        const cid = String(e.Course_ID || "");
        const bid = String(e.Batch_ID || "");
        const iid = String(e.Instructor_ID || "");
        return (
          courseSet.has(cid) ||
          (bid && batchSet.has(bid)) ||
          (iid && iid === instructor.instructorId)
        );
      })
      .map((e) => ({
        enrollmentId: String(e.Enrollment_ID || ""),
        studentName: String(e.Student_Name || ""),
        email: String(e.Email || ""),
        phone: String(e.Phone || ""),
        courseId: String(e.Course_ID || ""),
        courseTitle: String(e.Course_Title || ""),
        batchId: String(e.Batch_ID || ""),
        startDate: String(e.Start_Date || ""),
        endDate: String(e.End_Date || ""),
        score: String(e.Score || ""),
        grade: String(e.Grade || ""),
        enrollmentStatus: String(e.Enrollment_Status || "pending"),
      }));

    return NextResponse.json({ ok: true, instructor, students });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}

// ✅ POST — አሰልጣኝ መመዝገብ (admin only)
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const role = normalizeRole((session?.user as any)?.role);
    if (role !== "owner" && role !== "manager") {
      return NextResponse.json(
        { ok: false, error: "Admin only" },
        { status: 403 }
      );
    }

    const body = await req.json();
    if (body.action !== "register") {
      return NextResponse.json({ ok: false, error: "Invalid action" }, { status: 400 });
    }

    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").toLowerCase().trim();
    const phone = String(body.phone || "").trim();
    const specialization = String(body.specialization || "").trim();
    const assignedCourseIds = body.assignedCourseIds
      ? Array.isArray(body.assignedCourseIds)
        ? body.assignedCourseIds.join(",")
        : String(body.assignedCourseIds)
      : "";
    const assignedBatchIds = body.assignedBatchIds
      ? Array.isArray(body.assignedBatchIds)
        ? body.assignedBatchIds.join(",")
        : String(body.assignedBatchIds)
      : "";

    if (!fullName || !email || !phone) {
      return NextResponse.json(
        { ok: false, error: "fullName, email, phone required" },
        { status: 400 }
      );
    }

    const sheet = await ensureInstructorsSheet();
    const rows = await sheet.getRows();

    // ✅ ቀድሞ ተመዝግቦ ከሆነ
    const existing = rows.find(
      (r) => String(r.get("Email") || "").toLowerCase().trim() === email
    );
    if (existing) {
      return NextResponse.json(
        { ok: false, error: "ይህ ኢሜይል ቀድሞ ተመዝግቧል" },
        { status: 409 }
      );
    }

    const instructorId = `INST-${Date.now()}`;
    const status = String(body.status || "active").toLowerCase();
    await sheet.addRow({
      Instructor_ID: instructorId,
      Full_Name: fullName,
      Email: email,
      Phone: phone,
      Password_Hash: "",
      Specialization: specialization,
      Assigned_Course_IDs: assignedCourseIds,
      Assigned_Batch_IDs: assignedBatchIds,
      Can_Grade: "TRUE",
      Status: status,
      Created_At: new Date().toISOString(),
      Updated_At: new Date().toISOString(),
    });
    invalidateSheetCache();

    // ✅ ማሳወቂያ ላክ (status active ከሆነ)
    if (status === "active" || status === "approved") {
      await notifyInstructorApproved({
        instructorEmail: email,
        instructorName: fullName,
      });
    }

    return NextResponse.json({
      ok: true,
      instructorId,
      message: "አሰልጣኝ በስኬት ተመዝግቧል",
    });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}

// ✅ PATCH — አሰልጣኝ ማጽደቅ/ማሻሻል (admin only)
export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const role = normalizeRole((session?.user as any)?.role);
    if (role !== "owner" && role !== "manager") {
      return NextResponse.json({ ok: false, error: "Admin only" }, { status: 403 });
    }

    const body = await req.json();
    const email = String(body.email || "").toLowerCase().trim();
    if (!email) {
      return NextResponse.json({ ok: false, error: "email required" }, { status: 400 });
    }

    const sheet = await ensureInstructorsSheet();
    const rows = await sheet.getRows();
    const row = rows.find(
      (r) => String(r.get("Email") || "").toLowerCase().trim() === email
    );
    if (!row) {
      return NextResponse.json({ ok: false, error: "Instructor not found" }, { status: 404 });
    }

    const oldStatus = String(row.get("Status") || "").toLowerCase();

    if (body.status !== undefined) row.set("Status", body.status);
    if (body.assignedCourseIds !== undefined) {
      row.set(
        "Assigned_Course_IDs",
        Array.isArray(body.assignedCourseIds)
          ? body.assignedCourseIds.join(",")
          : String(body.assignedCourseIds)
      );
    }
    if (body.assignedBatchIds !== undefined) {
      row.set(
        "Assigned_Batch_IDs",
        Array.isArray(body.assignedBatchIds)
          ? body.assignedBatchIds.join(",")
          : String(body.assignedBatchIds)
      );
    }
    if (body.canGrade !== undefined) {
      row.set("Can_Grade", body.canGrade ? "TRUE" : "FALSE");
    }
    row.set("Updated_At", new Date().toISOString());
    await row.save();
    invalidateSheetCache();

    // ✅ አዲስ active ከሆነ ማሳወቂያ ላክ
    const newStatus = String(body.status || oldStatus).toLowerCase();
    if (
      (newStatus === "active" || newStatus === "approved") &&
      oldStatus !== "active" &&
      oldStatus !== "approved"
    ) {
      await notifyInstructorApproved({
        instructorEmail: email,
        instructorName: String(row.get("Full_Name") || ""),
      });
    }

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
