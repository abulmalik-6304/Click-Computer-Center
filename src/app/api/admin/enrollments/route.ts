// src/app/api/admin/enrollments/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import {
  ENROLLMENTS_SHEET,
  INSTRUCTORS_SHEET,
  ensureEnrollmentsSheet,
  ensureInstructorsSheet,
} from "@/lib/web-courses";
import { invalidateSheetCache } from "@/lib/google-sheets";
import { notifyEnrollment, notifyCourseMessage } from "@/lib/notifications";

export const dynamic = "force-dynamic";

function computeGrade(score: number): string {
  if (score >= 90) return "A+";
  if (score >= 85) return "A";
  if (score >= 80) return "A-";
  if (score >= 75) return "B+";
  if (score >= 70) return "B";
  if (score >= 60) return "C";
  if (score >= 50) return "D";
  return "F";
}

function getEffectiveEnrolledDate(o: any): string {
  const raw = String(o.Enrolled_Date || o.Enrolled_At || "").trim();
  return raw ? raw.slice(0, 10) : "";
}

async function resolveAccess(session: any) {
  const role = normalizeRole(session?.user?.role);
  if (role === "owner" || role === "manager") {
    return { allowed: true, isAdmin: true, instructor: null };
  }
  const email = String(session?.user?.email || "").toLowerCase().trim();
  if (!email) return { allowed: false, isAdmin: false, instructor: null };

  const instSheet = await ensureInstructorsSheet();
  const rows = await instSheet.getRows();
  const inst = rows.find(
    (r) => String(r.get("Email") || "").toLowerCase().trim() === email
  );
  if (!inst) return { allowed: false, isAdmin: false, instructor: null };

  const status = String(inst.get("Status") || "active").toLowerCase();
  if (status !== "active" && status !== "approved") {
    return { allowed: false, isAdmin: false, instructor: null };
  }

  return {
    allowed: true,
    isAdmin: false,
    instructor: {
      id: String(inst.get("Instructor_ID") || ""),
      name: String(inst.get("Full_Name") || ""),
      assignedCourseIds: String(inst.get("Assigned_Course_IDs") || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      assignedBatchIds: String(inst.get("Assigned_Batch_IDs") || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      canGrade:
        String(inst.get("Can_Grade") || "TRUE").toUpperCase() === "TRUE",
    },
  };
}

// ═══════════════════════════════════════════════════════════════
// ✅ የአሰልጣኝ ድርሻ ስሌት (ወሳኝ!)
// ═══════════════════════════════════════════════════════════════
async function creditInstructorShare(
  enrollmentRow: any
): Promise<{ ok: boolean; share?: number; error?: string }> {
  try {
    const selectedInstructorId =
      String(enrollmentRow.get("Selected_Instructor_ID") || "").trim() ||
      String(enrollmentRow.get("Instructor_ID") || "").trim();

    if (!selectedInstructorId) {
      return { ok: false, error: "No instructor assigned" };
    }

    const paidAmount = Number(enrollmentRow.get("Paid_Amount") || 0);
    if (paidAmount <= 0) {
      return { ok: false, error: "No payment to share" };
    }

    // ✅ ቀድሞ ድርሻ ከተመዘገበ አይድገም
    const alreadyEarned = Number(
      enrollmentRow.get("Instructor_Share_Earned") || 0
    );
    if (alreadyEarned > 0) {
      return { ok: true, share: alreadyEarned };
    }

    // ✅ የአሰልጣኙን % አምጣ
    const instSheet = await ensureInstructorsSheet();
    const instRows = await instSheet.getRows();
    const instRow = instRows.find(
      (r) => String(r.get("Instructor_ID")) === selectedInstructorId
    );
    if (!instRow) {
      return { ok: false, error: "Instructor not found" };
    }

    const mode = String(
      instRow.get("Revenue_Share_Mode") || "internal"
    ).toLowerCase();

    // ✅ internal → ድርሻ የለም
    if (mode !== "independent_50_50") {
      return { ok: true, share: 0 };
    }

    // ✅ የ % መጠን (ነባሪ 50)
    const pct = Math.max(
      0,
      Math.min(100, Number(instRow.get("Revenue_Share_Percent") || 50))
    );

    const share = Math.round((paidAmount * pct) / 100);

    // ✅ 1. Enrollment ላይ መዝግብ
    enrollmentRow.set("Instructor_Share_Earned", String(share));

    // ✅ 2. ወደ አሰልጣኙ ሂሳብ ጨምር
    const currentEarned = Number(instRow.get("Balance_Earned") || 0);
    instRow.set("Balance_Earned", String(currentEarned + share));
    instRow.set("Updated_At", new Date().toISOString());
    await instRow.save();
    invalidateSheetCache(INSTRUCTORS_SHEET);

    return { ok: true, share };
  } catch (e: any) {
    return { ok: false, error: e.message };
  }
}

// ✅ GET (እንደቀድሞው)
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const access = await resolveAccess(session);
  if (!access.allowed)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const sheet = await ensureEnrollmentsSheet();
    const rows = await sheet.getRows();
    let enrollments = rows.map((r) => {
      const o = r.toObject() as any;
      return {
        enrollmentId: String(o.Enrollment_ID || ""),
        customerId: String(o.Customer_ID || ""),
        studentName: String(o.Student_Name || ""),
        studentNameAm: String(o.Student_Name_Am || ""),
        email: String(o.Email || ""),
        phone: String(o.Phone || ""),
        gender: String(o.Gender || ""),
        nationalIdOrCode: String(o.National_ID_Or_Code || ""),
        photoUrl: String(o.Photo_URL || ""),
        courseId: String(o.Course_ID || ""),
        courseTitle: String(o.Course_Title || ""),
        batchId: String(o.Batch_ID || ""),
        startDate: String(o.Start_Date || ""),
        endDate: String(o.End_Date || ""),
        studyMode: String(o.Study_Mode || ""),
        totalFee: Number(o.Total_Fee || 0),
        installment1: Number(o.Installment_1 || 0),
        installment1Date: String(o.Installment_1_Date || ""),
        installment2: Number(o.Installment_2 || 0),
        installment2Date: String(o.Installment_2_Date || ""),
        paidAmount: Number(o.Paid_Amount || 0),
        remainingBalance: Number(o.Remaining_Balance || 0),
        paymentStatus: String(o.Payment_Status || "unpaid"),
        paymentMethod: String(o.Payment_Method || ""),
        transactionRef: String(o.Transaction_Ref || ""),
        receiptUrl: String(o.Receipt_URL || ""),
        enrollmentStatus: String(o.Enrollment_Status || "pending"),
        instructorId: String(o.Instructor_ID || ""),
        selectedInstructorId: String(o.Selected_Instructor_ID || ""),
        instructorShareEarned: Number(o.Instructor_Share_Earned || 0),
        score: String(o.Score || ""),
        grade: String(o.Grade || ""),
        assessmentsJson: String(o.Assessments_JSON || "[]"),
        instructorRemark: String(o.Instructor_Remark || ""),
        certificateId: String(o.Certificate_ID || ""),
        certificateStatus: String(o.Certificate_Status || "pending"),
        certificateIssuedAt: String(o.Certificate_Issued_At || ""),
        enrolledDate: getEffectiveEnrolledDate(o),
        enrolledAt: String(o.Enrolled_At || ""),
      };
    });

    if (!access.isAdmin && access.instructor) {
      const allowedCourses = new Set(access.instructor.assignedCourseIds);
      const allowedBatches = new Set(access.instructor.assignedBatchIds);
      enrollments = enrollments.filter(
        (e) =>
          allowedCourses.has(e.courseId) ||
          (e.batchId && allowedBatches.has(e.batchId)) ||
          e.instructorId === access.instructor?.id ||
          e.selectedInstructorId === access.instructor?.id
      );
    }

    return NextResponse.json({
      enrollments,
      access: { isAdmin: access.isAdmin, instructor: access.instructor },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// ✅ PUT (አውቶማቲክ ማሳወቂያ + የአሰልጣኝ ድርሻ ስሌት)
export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const access = await resolveAccess(session);
  if (!access.allowed)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();

    // 1. Batch cohort start date + SMS notification
    if (body.action === "start_batch_cohort") {
      if (!access.isAdmin)
        return NextResponse.json({ error: "Admin only" }, { status: 403 });

      const courseId = String(body.courseId || "").trim();
      const startDate = String(body.startDate || "").trim();
      const endDate = String(body.endDate || "").trim();
      const fromDate = String(body.enrolledFromDate || "").trim();
      const toDate = String(body.enrolledToDate || "").trim();
      const instructorId = String(body.instructorId || "").trim();
      const smsNote = String(body.smsNote || "").trim();

      if (!courseId || !startDate) {
        return NextResponse.json(
          { error: "courseId and startDate are required" },
          { status: 400 }
        );
      }

      const sheet = await ensureEnrollmentsSheet();
      const rows = await sheet.getRows();
      const now = new Date().toISOString();
      const batchId = `BATCH-${startDate.replace(/-/g, "")}-${courseId
        .slice(0, 8)
        .toUpperCase()}`;

      let updatedCount = 0;
      const notified: Array<{ enrollmentId: string; name: string; email: string }> = [];

      for (const row of rows) {
        const o = row.toObject() as any;
        if (String(o.Course_ID || "").trim() !== courseId) continue;

        const enrDate = getEffectiveEnrolledDate(o);
        if (fromDate && (!enrDate || enrDate < fromDate)) continue;
        if (toDate && (!enrDate || enrDate > toDate)) continue;

        row.set("Batch_ID", batchId);
        row.set("Start_Date", startDate);
        if (endDate) row.set("End_Date", endDate);
        if (instructorId) row.set("Instructor_ID", instructorId);

        const defaultNotice = `ስልጠናው የሚጀምርበት ቀን ${startDate} ነው (${batchId}).`;
        row.set("Instructor_Remark", smsNote || defaultNotice);
        row.set("Updated_At", now);
        await row.save();

        updatedCount += 1;
        notified.push({
          enrollmentId: String(o.Enrollment_ID || ""),
          name: String(o.Student_Name || ""),
          email: String(o.Email || "").toLowerCase().trim(),
        });
      }

      invalidateSheetCache(ENROLLMENTS_SHEET);

      const courseTitle = rows
        .map((r) => r.toObject() as any)
        .find((o) => String(o.Course_ID || "").trim() === courseId)?.Course_Title || "";

      for (const n of notified) {
        if (!n.email) continue;
        await notifyCourseMessage({
          studentEmail: n.email,
          courseTitle: courseTitle || courseId,
          message: smsNote || `ስልጠናው የሚጀምርበት ቀን ${startDate} ነው። (ባች: ${batchId})`,
        });
      }

      return NextResponse.json({
        ok: true,
        batchId,
        startDate,
        updatedCount,
        notifiedStudents: notified,
      });
    }

    // 2. Block / Unblock an entire Batch
    if (body.action === "block_batch" || body.action === "unblock_batch") {
      if (!access.isAdmin)
        return NextResponse.json({ error: "Admin only" }, { status: 403 });

      const batchId = String(body.batchId || "").trim();
      if (!batchId)
        return NextResponse.json({ error: "batchId required" }, { status: 400 });

      const sheet = await ensureEnrollmentsSheet();
      const rows = await sheet.getRows();
      const now = new Date().toISOString();
      let updatedCount = 0;

      for (const row of rows) {
        if (String(row.get("Batch_ID") || "").trim() === batchId) {
          row.set(
            "Enrollment_Status",
            body.action === "block_batch" ? "blocked" : "approved"
          );
          row.set("Updated_At", now);
          await row.save();
          updatedCount += 1;
        }
      }

      invalidateSheetCache(ENROLLMENTS_SHEET);
      return NextResponse.json({ ok: true, batchId, updatedCount });
    }

    // 3. Individual enrollment update
    const enrollmentId = String(body.enrollmentId || body.id || "").trim();
    if (!enrollmentId) {
      return NextResponse.json({ error: "Enrollment ID required" }, { status: 400 });
    }

    const sheet = await ensureEnrollmentsSheet();
    const rows = await sheet.getRows();
    const row = rows.find(
      (r) => String(r.get("Enrollment_ID")) === enrollmentId
    );
    if (!row) {
      return NextResponse.json({ error: "Enrollment not found" }, { status: 404 });
    }

    const prevStatus = String(row.get("Enrollment_Status") || "pending").toLowerCase();
    const studentEmail = String(row.get("Email") || "").toLowerCase().trim();
    const courseTitle = String(row.get("Course_Title") || "");

    // አሰልጣኝ ከሆነ የውጤት ፍቃድ እና የኮርስ/ባች ባለቤትነት ይፈተሻል
    if (!access.isAdmin) {
      if (!access.instructor?.canGrade) {
        return NextResponse.json(
          { error: "Grading permission has been disabled by Admin." },
          { status: 403 }
        );
      }
      const courseId = String(row.get("Course_ID") || "");
      const batchId = String(row.get("Batch_ID") || "");
      const assignedInstId =
        String(row.get("Instructor_ID") || "") ||
        String(row.get("Selected_Instructor_ID") || "");
      const hasAccessToRow =
        access.instructor.assignedCourseIds.includes(courseId) ||
        (batchId && access.instructor.assignedBatchIds.includes(batchId)) ||
        (assignedInstId && assignedInstId === access.instructor.id);

      if (!hasAccessToRow) {
        return NextResponse.json(
          { error: "You are not assigned to this course or batch." },
          { status: 403 }
        );
      }

      if (body.score !== undefined) {
        const numScore = Number(body.score);
        row.set("Score", String(body.score));
        row.set(
          "Grade",
          body.grade || (!isNaN(numScore) ? computeGrade(numScore) : "")
        );
      }
      if (body.assessmentsJson !== undefined) {
        row.set("Assessments_JSON", String(body.assessmentsJson));
      }
      if (body.instructorRemark !== undefined) {
        row.set("Instructor_Remark", String(body.instructorRemark));
      }
      row.set("Instructor_ID", access.instructor.id);
      row.set("Updated_At", new Date().toISOString());
      await row.save();
      invalidateSheetCache(ENROLLMENTS_SHEET);
      return NextResponse.json({ ok: true });
    }

    // 👑 አድሚን ሙሉ መብት
    if (body.studentName !== undefined) row.set("Student_Name", body.studentName);
    if (body.studentNameAm !== undefined) row.set("Student_Name_Am", body.studentNameAm);
    if (body.email !== undefined) row.set("Email", body.email);
    if (body.phone !== undefined) row.set("Phone", body.phone);
    if (body.gender !== undefined) row.set("Gender", body.gender);
    if (body.nationalIdOrCode !== undefined) row.set("National_ID_Or_Code", body.nationalIdOrCode);
    if (body.photoUrl !== undefined) row.set("Photo_URL", body.photoUrl);
    if (body.batchId !== undefined) row.set("Batch_ID", body.batchId);
    if (body.startDate !== undefined) row.set("Start_Date", body.startDate);
    if (body.endDate !== undefined) row.set("End_Date", body.endDate);
    if (body.enrolledDate !== undefined) row.set("Enrolled_Date", body.enrolledDate);
    if (body.studyMode !== undefined) row.set("Study_Mode", body.studyMode);
    if (body.instructorId !== undefined) row.set("Instructor_ID", body.instructorId);
    if (body.selectedInstructorId !== undefined)
      row.set("Selected_Instructor_ID", body.selectedInstructorId);

    // 💳 ክፍያ ስሌት
    const totalFee =
      body.totalFee !== undefined
        ? Number(body.totalFee)
        : Number(row.get("Total_Fee") || 0);
    const inst1 =
      body.installment1 !== undefined
        ? Number(body.installment1)
        : Number(row.get("Installment_1") || 0);
    const inst2 =
      body.installment2 !== undefined
        ? Number(body.installment2)
        : Number(row.get("Installment_2") || 0);

    const paidAmount = inst1 + inst2;
    const remainingBalance = Math.max(0, totalFee - paidAmount);
    const paymentStatus =
      paidAmount <= 0 ? "unpaid" : remainingBalance === 0 ? "paid" : "partial";

    row.set("Total_Fee", totalFee);
    row.set("Installment_1", inst1);
    if (body.installment1Date !== undefined) row.set("Installment_1_Date", body.installment1Date);
    else if (inst1 > 0 && !row.get("Installment_1_Date"))
      row.set("Installment_1_Date", new Date().toISOString().slice(0, 10));

    row.set("Installment_2", inst2);
    if (body.installment2Date !== undefined) row.set("Installment_2_Date", body.installment2Date);
    else if (inst2 > 0 && !row.get("Installment_2_Date"))
      row.set("Installment_2_Date", new Date().toISOString().slice(0, 10));

    row.set("Paid_Amount", paidAmount);
    row.set("Remaining_Balance", remainingBalance);
    row.set("Payment_Status", paymentStatus);

    // 📝 ውጤት
    if (body.score !== undefined) {
      const sStr = String(body.score).trim();
      row.set("Score", sStr);
      const sNum = Number(sStr);
      row.set(
        "Grade",
        body.grade !== undefined
          ? body.grade
          : sStr !== "" && !isNaN(sNum)
          ? computeGrade(sNum)
          : ""
      );
    }
    if (body.instructorRemark !== undefined) {
      row.set("Instructor_Remark", body.instructorRemark);
    }

    // 🏆 ሰርትፊኬት
    if (body.certificateStatus !== undefined) {
      row.set("Certificate_Status", body.certificateStatus);
      if (body.certificateStatus === "issued") {
        const existingCert = String(row.get("Certificate_ID") || "").trim();
        if (!existingCert) {
          const year = new Date().getFullYear();
          const rand = String(Math.floor(1000 + Math.random() * 9000));
          row.set("Certificate_ID", `CCC-${year}-${rand}`);
        }
        row.set("Certificate_Issued_At", new Date().toISOString());
      }
    }

    // ✅ የምዝገባ ሁኔታ
    let newStatus = prevStatus;
    if (body.enrollmentStatus !== undefined) {
      newStatus = String(body.enrollmentStatus).toLowerCase();
      row.set("Enrollment_Status", body.enrollmentStatus);
    } else if (paidAmount > 0 && prevStatus === "pending") {
      // ✅ ክፍያ ካለ በራስ-ሰር approve
      newStatus = "approved";
      row.set("Enrollment_Status", "approved");
    }

    // ✅ ወሳኝ ማስተካከያ: ሁኔታ ወደ approved ከተቀየረ → የአሰልጣኝ ድርሻ ስላ
    let shareCredited = 0;
    if (
      newStatus === "approved" ||
      newStatus === "enrolled" ||
      newStatus === "active"
    ) {
      const creditResult = await creditInstructorShare(row);
      if (creditResult.ok && creditResult.share) {
        shareCredited = creditResult.share;
      }
    }

    // ✅ ማሳወቂያ ላክ
    if (studentEmail && prevStatus !== newStatus) {
      if (
        newStatus === "approved" ||
        newStatus === "enrolled" ||
        newStatus === "active"
      ) {
        await notifyEnrollment({
          studentEmail,
          courseTitle: courseTitle || "ኮርስ",
          enrollmentId,
          status: "approved",
        });
      } else if (newStatus === "pending") {
        await notifyEnrollment({
          studentEmail,
          courseTitle: courseTitle || "ኮርስ",
          enrollmentId,
          status: "pending",
        });
      }
    }

    if (body.assessmentsJson !== undefined) {
      row.set("Assessments_JSON", String(body.assessmentsJson));
    }

    row.set("Updated_At", new Date().toISOString());
    await row.save();
    invalidateSheetCache(ENROLLMENTS_SHEET);

    return NextResponse.json({
      ok: true,
      shareCredited,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// ✅ DELETE (እንደቀድሞው)
export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const access = await resolveAccess(session);
  if (!access.allowed || !access.isAdmin)
    return NextResponse.json({ error: "Admin only" }, { status: 403 });

  try {
    const enrollmentId = String(
      req.nextUrl.searchParams.get("enrollmentId") ||
        req.nextUrl.searchParams.get("id") ||
        ""
    ).trim();
    if (!enrollmentId) {
      return NextResponse.json({ error: "Enrollment ID required" }, { status: 400 });
    }

    const sheet = await ensureEnrollmentsSheet();
    const rows = await sheet.getRows();
    const row = rows.find(
      (r) => String(r.get("Enrollment_ID") || "").trim() === enrollmentId
    );
    if (!row) {
      return NextResponse.json({ error: "Enrollment not found" }, { status: 404 });
    }

    await row.delete();
    invalidateSheetCache(ENROLLMENTS_SHEET);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
