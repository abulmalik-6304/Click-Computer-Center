// src/app/api/admin/nav-badges/route.ts
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSheet, SHEETS } from "@/lib/google-sheets";
import { ensureEnrollmentsSheet } from "@/lib/web-courses";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let digitalOrders = 0;
  let announcements = 0;
  let clients = 0;
  let courseEnrollments = 0;

  // 1. Pending Digital Orders count
  try {
    const digSheet = await getSheet("Digital_Orders_TBL");
    const rows = await digSheet.getRows();
    digitalOrders = rows.filter((r) => {
      const st = String(r.get("Status") || "pending").trim().toLowerCase();
      return st === "pending" || st === "awaiting" || st === "unpaid";
    }).length;
  } catch {
    digitalOrders = 0;
  }

  // 2. Announcements count
  try {
    const annSheet = await getSheet(SHEETS.ANNOUNCEMENTS);
    const rows = await annSheet.getRows();
    announcements = rows.filter((r) => {
      const title = String(r.get("Title") || "").trim();
      const active = String(r.get("Active") ?? "TRUE").trim().toUpperCase();
      return Boolean(title) && active !== "FALSE";
    }).length;
  } catch {
    announcements = 0;
  }

  // 3. Clients + Recent Enrollment/Activity count to check
  try {
    let customerCount = 0;
    try {
      const custSheet = await getSheet(SHEETS.WEB_CUSTOMERS);
      const cRows = await custSheet.getRows();
      customerCount = cRows.filter(
        (r) => String(r.get("Email") || r.get("Full_Name") || "").trim().length > 0
      ).length;
    } catch {
      customerCount = 0;
    }

    let pendingOrNewEnrollments = 0;
    try {
      const trainSheet = await getSheet(SHEETS.TRAINING);
      const tRows = await trainSheet.getRows();
      pendingOrNewEnrollments = tRows.filter((r) => {
        const paySt = String(r.get("Payment_Status") || "Pending").trim().toLowerCase();
        return paySt !== "paid" && paySt !== "completed";
      }).length;
    } catch {
      pendingOrNewEnrollments = 0;
    }

    clients = customerCount + pendingOrNewEnrollments;
  } catch {
    clients = 0;
  }

  // 4. Pending Course Enrollments (awaiting receipt / admin approval)
  try {
    const enrSheet = await ensureEnrollmentsSheet();
    const eRows = await enrSheet.getRows();
    courseEnrollments = eRows.filter((r) => {
      const enrollmentStatus = String(r.get("Enrollment_Status") || "pending")
        .trim()
        .toLowerCase();
      const paymentStatus = String(r.get("Payment_Status") || "")
        .trim()
        .toLowerCase();

      return (
        enrollmentStatus === "pending" ||
        enrollmentStatus === "pending_review" ||
        paymentStatus === "pending_verification"
      );
    }).length;
  } catch {
    courseEnrollments = 0;
  }

  return NextResponse.json({
    digitalOrders,
    announcements,
    clients,
    courseEnrollments,
  });
}
