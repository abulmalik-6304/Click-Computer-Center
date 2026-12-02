// src/app/api/courses/enroll/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerClientSession } from "@/lib/client-auth";
import {
  ENROLLMENTS_SHEET,
  ensureEnrollmentsSheet,
  getWebCourseById,
} from "@/lib/web-courses";
import { computeEndDateFromDuration } from "@/lib/training-engine";
import { invalidateSheetCache } from "@/lib/google-sheets";

export const dynamic = "force-dynamic";

function mapEnrollment(o: any) {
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
    studyMode: String(o.Study_Mode || ""),
    startDate: String(o.Start_Date || ""),
    endDate: String(o.End_Date || ""),
    selectedInstructorId: String(o.Selected_Instructor_ID || ""),
    instructorShareEarned: Number(o.Instructor_Share_Earned || 0),
    assessmentsJson: String(o.Assessments_JSON || "[]"),
    isExpired: String(o.Is_Expired || "FALSE").toUpperCase() === "TRUE",
    totalFee: Number(o.Total_Fee || 0),
    installment1: Number(o.Installment_1 || 0),
    installment1Date: String(o.Installment_1_Date || ""),
    installment2: Number(o.Installment_2 || 0),
    installment2Date: String(o.Installment_2_Date || ""),
    paidAmount: Number(o.Paid_Amount || 0),
    remainingBalance: Number(o.Remaining_Balance || 0),
    paymentStatus: String(o.Payment_Status || "pending_verification"),
    paymentMethod: String(o.Payment_Method || ""),
    transactionRef: String(o.Transaction_Ref || ""),
    receiptUrl: String(o.Receipt_URL || ""),
    enrollmentStatus: String(o.Enrollment_Status || "pending"),
    instructorId: String(o.Instructor_ID || ""),
    score: String(o.Score || ""),
    grade: String(o.Grade || ""),
    instructorRemark: String(o.Instructor_Remark || ""),
    certificateId: String(o.Certificate_ID || ""),
    certificateStatus: String(o.Certificate_Status || "pending"),
    certificateIssuedAt: String(o.Certificate_Issued_At || ""),
    enrolledAt: String(o.Enrolled_At || ""),
  };
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const courseId = String(searchParams.get("courseId") || "").trim();
    const emailParam = String(searchParams.get("email") || "")
      .trim()
      .toLowerCase();

    const clientSession = await getServerClientSession();
    const email = emailParam || clientSession?.email?.toLowerCase() || "";
    if (!email) {
      return NextResponse.json({ enrollment: null, enrollments: [] });
    }

    const sheet = await ensureEnrollmentsSheet();
    const rows = await sheet.getRows();
    const matches = rows
      .map((r) => mapEnrollment(r.toObject()))
      .filter((e) => e.email.toLowerCase() === email);

    const enrollment = courseId
      ? matches.find((e) => e.courseId === courseId) || null
      : matches[0] || null;

    return NextResponse.json({ enrollment, enrollments: matches });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const courseId = String(body.courseId || "").trim();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const paymentMethod = String(body.paymentMethod || "").trim();
    const transactionRef = String(body.transactionRef || "").trim();
    const receiptUrl = String(body.receiptUrl || "").trim();
    const paidSubmitted = Number(body.paidSubmitted || 0);

    if (!courseId || !fullName || !email || !phone) {
      return NextResponse.json(
        { ok: false, error: "ኮርስ፣ ሙሉ ስም፣ ኢሜይል እና ስልክ ቁጥር ያስፈልጋሉ።" },
        { status: 400 }
      );
    }

    if (!paymentMethod || (!receiptUrl && !transactionRef)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "የክፍያ ዘዴ (Telebirr / CBE / Dashen Bank) እና የደረሰኝ ፎቶ ወይም የግብይት መለያ ቁጥር ያስገቡ።",
        },
        { status: 400 }
      );
    }

    const course = await getWebCourseById(courseId);
    if (!course) {
      return NextResponse.json(
        { ok: false, error: "ኮርሱ አልተገኘም።" },
        { status: 404 }
      );
    }

    const clientSession = await getServerClientSession();
    const sheet = await ensureEnrollmentsSheet();
    const rows = await sheet.getRows();

    const existing = rows.find(
      (r) =>
        String(r.get("Course_ID")) === courseId &&
        String(r.get("Email") || "").toLowerCase().trim() === email
    );

    if (existing) {
      if (receiptUrl) existing.set("Receipt_URL", receiptUrl);
      if (transactionRef) existing.set("Transaction_Ref", transactionRef);
      if (paymentMethod) existing.set("Payment_Method", paymentMethod);
      if (body.photoUrl) existing.set("Photo_URL", String(body.photoUrl).trim());
      if (body.selectedInstructorId) {
        existing.set(
          "Selected_Instructor_ID",
          String(body.selectedInstructorId).trim()
        );
      }
      existing.set("Payment_Status", "pending_verification");
      existing.set("Updated_At", new Date().toISOString());
      await existing.save();
      invalidateSheetCache(ENROLLMENTS_SHEET);
      return NextResponse.json({
        ok: true,
        alreadyEnrolled: true,
        enrollment: mapEnrollment(existing.toObject()),
      });
    }

    const maxNum = rows.reduce((max, r) => {
      const id = String(r.get("Enrollment_ID") || "");
      const n = Number(id.replace("ENR-", ""));
      return isNaN(n) ? max : Math.max(max, n);
    }, 0);
    const enrollmentId = `ENR-${String(maxNum + 1).padStart(4, "0")}`;
    const now = new Date().toISOString();
    const totalFee = Number(course.fee || 0);
    const startDate = String(body.startDate || now.slice(0, 10));
    const endDate =
      String(body.endDate || "") ||
      computeEndDateFromDuration(
        startDate,
        `${course.duration.en} ${course.duration.am}`
      );
    const selectedInstructorId = String(
      body.selectedInstructorId || ""
    ).trim();

    const record = {
      Enrollment_ID: enrollmentId,
      Customer_ID: clientSession?.customerId || "",
      Student_Name: fullName,
      Student_Name_Am: String(body.fullNameAm || "").trim(),
      Email: email,
      Phone: phone,
      Gender: String(body.gender || "").trim(),
      National_ID_Or_Code: String(body.nationalIdOrCode || "").trim(),
      Photo_URL: String(body.photoUrl || "").trim(),
      Course_ID: course.id,
      Course_Title: course.title.en || course.title.am,
      Study_Mode: String(body.studyMode || "Online (YouTube)"),
      Start_Date: startDate,
      End_Date: endDate,
      Selected_Instructor_ID: selectedInstructorId,
      Instructor_Share_Earned: 0,
      Assessments_JSON: "[]",
      Is_Expired: "FALSE",
      Total_Fee: totalFee,
      Installment_1: paidSubmitted > 0 ? paidSubmitted : 0,
      Installment_1_Date: now.slice(0, 10),
      Installment_2: 0,
      Installment_2_Date: "",
      Paid_Amount: 0,
      Remaining_Balance: totalFee,
      Payment_Status: "pending_verification",
      Payment_Method: paymentMethod,
      Transaction_Ref: transactionRef,
      Receipt_URL: receiptUrl,
      Enrollment_Status: "pending",
      Instructor_ID: selectedInstructorId,
      Score: "",
      Grade: "",
      Instructor_Remark: "",
      Certificate_ID: "",
      Certificate_Status: "pending",
      Certificate_Issued_At: "",
      Enrolled_At: now,
      Updated_At: now,
    };

    await sheet.addRow(record);
    invalidateSheetCache(ENROLLMENTS_SHEET);

    return NextResponse.json({
      ok: true,
      enrollment: mapEnrollment(record),
    });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
