// src/app/api/client/account/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getSheet, SHEETS } from "@/lib/google-sheets";
import {
  ensureEnrollmentsSheet,
  ensureInstructorsSheet,
} from "@/lib/web-courses";

export const dynamic = "force-dynamic";

// ✅ Cookie session ከደንበኛ ማንነት
function resolveClientEmail(req: NextRequest): string {
  const cookieEmail = req.cookies.get("client_email")?.value || "";
  const clientAuth = req.cookies.get("client_auth")?.value || "";
  if (clientAuth && cookieEmail) return cookieEmail.toLowerCase().trim();
  return "";
}

// ✅ GET — የደንበኛ ዳሽቦርድ ሙሉ ዳታ
export async function GET(req: NextRequest) {
  try {
    const email = resolveClientEmail(req);
    if (!email) {
      return NextResponse.json(
        { error: "Not authenticated", authenticated: false },
        { status: 401 }
      );
    }

    // 1. የደንበኛ መረጃ ከ USERS sheet
    const usersSheet = await getSheet(SHEETS.USERS);
    const userRows = await usersSheet.getRows();
    const userRow = userRows.find(
      (r) =>
        String(r.get("User_Email") || "").toLowerCase().trim() === email
    );

    if (!userRow) {
      return NextResponse.json(
        { error: "User not found", authenticated: false },
        { status: 404 }
      );
    }

    const userObj = userRow.toObject() as any;
    const client = {
      fullName: String(userObj.User_Name || userObj.Full_Name || ""),
      email: String(userObj.User_Email || email),
      phone: String(userObj.Phone || userObj.User_Phone || ""),
      city: String(userObj.City || ""),
      address: String(userObj.Address || ""),
      photoUrl: String(userObj.Profile_Picture || userObj.Photo_URL || ""),
      bankName: String(userObj.Bank_Name || ""),
      accountName: String(userObj.Account_Name || ""),
      accountNumber: String(userObj.Account_Number || ""),
    };

    // 2. Enrollments
    const enrSheet = await ensureEnrollmentsSheet();
    const enrRows = await enrSheet.getRows();
    const enrollments = enrRows
      .map((r) => r.toObject() as any)
      .filter((o) => String(o.Email || "").toLowerCase().trim() === email)
      .map((o) => ({
        enrollmentId: String(o.Enrollment_ID || ""),
        courseId: String(o.Course_ID || ""),
        courseTitle: String(o.Course_Title || ""),
        batchId: String(o.Batch_ID || ""),
        startDate: String(o.Start_Date || ""),
        endDate: String(o.End_Date || ""),
        totalFee: Number(o.Total_Fee || 0),
        paidAmount: Number(o.Paid_Amount || 0),
        remainingBalance: Number(o.Remaining_Balance || 0),
        paymentStatus: String(o.Payment_Status || "unpaid"),
        enrollmentStatus: String(o.Enrollment_Status || "pending"),
        instructorRemark: String(o.Instructor_Remark || ""),
        certificateStatus: String(o.Certificate_Status || "pending"),
        score: String(o.Score || ""),
        grade: String(o.Grade || ""),
        enrolledDate: String(o.Enrolled_Date || "").slice(0, 10),
      }));

    // 3. የአሰልጣኝ መሆን ማረጋገጫ
    let instructor = null;
    let isInstructor = false;
    try {
      const instSheet = await ensureInstructorsSheet();
      const instRows = await instSheet.getRows();
      const instRow = instRows.find(
        (r) =>
          String(r.get("Email") || "").toLowerCase().trim() === email
      );
      if (instRow) {
        const o = instRow.toObject() as any;
        const status = String(o.Status || "").toLowerCase();
        if (status === "active" || status === "approved") {
          isInstructor = true;
          instructor = {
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
            photoUrl: String(o.Photo_URL || client.photoUrl || ""),
            bankName: String(o.Bank_Name || client.bankName || ""),
            accountName: String(o.Account_Name || client.accountName || ""),
            accountNumber: String(o.Account_Number || client.accountNumber || ""),
          };
        }
      }
    } catch {
      /* skip */
    }

    // 4. የፊዚካል እና ዲጂታል ኦርደሮች (ካሉ)
    let orders: any[] = [];
    let digitalOrders: any[] = [];
    try {
      const ordSheet = await getSheet("Web_Orders_TBL").catch(() => null);
      if (ordSheet) {
        const rows = await ordSheet.getRows();
        orders = rows
          .map((r) => r.toObject() as any)
          .filter(
            (o) =>
              String(o.Customer_Email || o.Email || "")
                .toLowerCase()
                .trim() === email
          );
      }
    } catch {}
    try {
      const dOrdSheet = await getSheet("Digital_Orders_TBL").catch(() => null);
      if (dOrdSheet) {
        const rows = await dOrdSheet.getRows();
        digitalOrders = rows
          .map((r) => r.toObject() as any)
          .filter(
            (o) =>
              String(o.Buyer_Email || o.Email || "")
                .toLowerCase()
                .trim() === email
          );
      }
    } catch {}

    return NextResponse.json({
      authenticated: true,
      client,
      enrollments,
      orders,
      digitalOrders,
      isInstructor,
      instructor,
      announcements: [],
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// ✅ PUT — ፕሮፋይል አስተካክል
export async function PUT(req: NextRequest) {
  try {
    const email = resolveClientEmail(req);
    if (!email) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const body = await req.json();
    const usersSheet = await getSheet(SHEETS.USERS);
    const rows = await usersSheet.getRows();
    const row = rows.find(
      (r) => String(r.get("User_Email") || "").toLowerCase().trim() === email
    );
    if (!row) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (body.fullName !== undefined) row.set("User_Name", body.fullName);
    if (body.phone !== undefined) row.set("Phone", body.phone);
    if (body.city !== undefined) row.set("City", body.city);
    if (body.address !== undefined) row.set("Address", body.address);
    if (body.photoUrl !== undefined) row.set("Profile_Picture", body.photoUrl);
    if (body.bankName !== undefined) row.set("Bank_Name", body.bankName);
    if (body.accountName !== undefined) row.set("Account_Name", body.accountName);
    if (body.accountNumber !== undefined) row.set("Account_Number", body.accountNumber);
    row.set("Updated_At", new Date().toISOString());
    await row.save();

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
