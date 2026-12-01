// src/app/api/admin/client-activity/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSheet, SHEETS } from "@/lib/google-sheets";
import { normalizeRole } from "@/lib/roles";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = normalizeRole((session.user as any)?.role);
  if (role !== "owner" && role !== "manager") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    let customers: any[] = [];
    try {
      const custSheet = await getSheet(SHEETS.WEB_CUSTOMERS);
      const rows = await custSheet.getRows();
      customers = rows.map((r, idx) => ({
        id: String(r.get("Customer_ID") || `CUS-${idx + 1}`),
        fullName: String(r.get("Full_Name") || ""),
        email: String(r.get("Email") || ""),
        phone: String(r.get("Phone") || ""),
        city: String(r.get("City") || ""),
        avatarUrl: String(r.get("Avatar_URL") || ""),
        status: String(r.get("Status") || "Active"),
        createdAt: String(r.get("Created_At") || ""),
      }));
    } catch {
      customers = [];
    }

    let enrollments: any[] = [];
    try {
      const trainSheet = await getSheet(SHEETS.TRAINING);
      const rows = await trainSheet.getRows();
      enrollments = rows
        .map((r, idx) => ({
          id: String(r.get("Training_ID") || `TRN-${idx + 1}`),
          studentName: String(
            r.get("Full_Name") || r.get("Student_Name") || r.get("Name") || ""
          ),
          email: String(r.get("Email") || ""),
          phone: String(r.get("Phone") || ""),
          courseName: String(r.get("Course_Name") || r.get("Course") || ""),
          schedule: String(r.get("Schedule") || r.get("Batch") || ""),
          feePaid: Number(
            r.get("Fee_Paid") ||
              r.get("Paid_Amount") ||
              r.get("Amount_Paid") ||
              r.get("Amount") ||
              0
          ),
          paymentStatus: String(r.get("Payment_Status") || "Pending"),
          status: String(r.get("Status") || "Enrolled"),
          notes: String(r.get("Notes") || ""),
          date: String(r.get("Date") || r.get("Created_At") || ""),
        }))
        .reverse();
    } catch {
      enrollments = [];
    }

    let digitalOrders: any[] = [];
    try {
      const digSheet = await getSheet("Digital_Orders_TBL");
      const rows = await digSheet.getRows();
      digitalOrders = rows
        .map((r, idx) => ({
          id: String(r.get("Order_ID") || `DIG-${idx + 1}`),
          productTitle: String(r.get("Product_Title") || ""),
          customerName: String(r.get("Customer_Name") || ""),
          customerPhone: String(r.get("Customer_Phone") || ""),
          customerEmail: String(r.get("Customer_Email") || ""),
          amount: Number(r.get("Payment_Amount") || r.get("Price") || 0),
          paymentReference: String(r.get("Payment_Reference") || ""),
          status: String(r.get("Status") || "pending"),
          createdAt: String(r.get("Created_At") || ""),
        }))
        .reverse();
    } catch {
      digitalOrders = [];
    }

    return NextResponse.json({
      customers,
      enrollments,
      digitalOrders,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// Update enrollment payment / status from admin
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = normalizeRole((session.user as any)?.role);
  if (role !== "owner" && role !== "manager") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { id, paymentStatus, status, feePaid, notes } = body;
    if (!id) {
      return NextResponse.json({ error: "Enrollment ID required" }, { status: 400 });
    }

    const trainSheet = await getSheet(SHEETS.TRAINING);
    const rows = await trainSheet.getRows();
    const row = rows.find(
      (r, idx) => String(r.get("Training_ID") || `TRN-${idx + 1}`) === String(id)
    );

    if (!row) {
      return NextResponse.json({ error: "Enrollment not found" }, { status: 404 });
    }

    if (paymentStatus !== undefined) {
      row.set("Payment_Status", String(paymentStatus));
    }
    if (status !== undefined) {
      row.set("Status", String(status));
    }
    if (feePaid !== undefined) {
      const numericFee = Number(feePaid) || 0;
      if (row.get("Fee_Paid") !== undefined) row.set("Fee_Paid", numericFee);
      else if (row.get("Amount_Paid") !== undefined) row.set("Amount_Paid", numericFee);
      else if (row.get("Amount") !== undefined) row.set("Amount", numericFee);
      else row.set("Fee_Paid", numericFee);
    }
    if (notes !== undefined) {
      row.set("Notes", String(notes));
    }

    await row.save();
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
