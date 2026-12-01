// src/app/api/admin/client-activity/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSheet, SHEETS } from "@/lib/google-sheets";
import { normalizeRole } from "@/lib/roles";

export const revalidate = 0;
export const dynamic = "force-dynamic";

function isAuthorized(session: any) {
  if (!session) return false;
  const role = normalizeRole(session.user?.role);
  return role === "owner" || role === "manager";
}

function generateOtpCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!isAuthorized(session)) {
    return NextResponse.json(
      { error: !session ? "Unauthorized" : "Forbidden" },
      { status: !session ? 401 : 403 }
    );
  }

  try {
    let customers: any[] = [];
    try {
      const custSheet = await getSheet(SHEETS.WEB_CUSTOMERS);
      const rows = await custSheet.getRows();
      customers = rows
        .filter((r) => String(r.get("Email") || r.get("Full_Name") || "").trim().length > 0)
        .map((r, idx) => {
          const passwordHash = String(r.get("Password_Hash") || "").trim();
          const resetToken = String(r.get("Reset_Token") || "").trim();
          return {
            id: String(r.get("Customer_ID") || `CUS-${idx + 1}`),
            fullName: String(r.get("Full_Name") || ""),
            email: String(r.get("Email") || ""),
            phone: String(r.get("Phone") || ""),
            address: String(r.get("Address") || ""),
            city: String(r.get("City") || ""),
            avatarUrl: String(r.get("Avatar_URL") || ""),
            about: String(r.get("About") || ""),
            status: String(r.get("Status") || "Active"),
            emailVerified: String(r.get("Email_Verified") || ""),
            hasPassword: Boolean(passwordHash),
            passwordPreview: passwordHash ? "•••••••• (Hashed)" : "Not Set",
            activeOtp: resetToken || "",
            createdAt: String(r.get("Created_At") || ""),
            lastLogin: String(r.get("Last_Login") || ""),
          };
        });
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
          email: String(r.get("Email") || "").trim().toLowerCase(),
          phone: String(r.get("Phone") || "").replace(/\s+/g, ""),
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
          customerPhone: String(r.get("Customer_Phone") || "").replace(/\s+/g, ""),
          customerEmail: String(r.get("Customer_Email") || "").trim().toLowerCase(),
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

// Send password reset OTP to a client
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!isAuthorized(session)) {
    return NextResponse.json(
      { error: !session ? "Unauthorized" : "Forbidden" },
      { status: !session ? 401 : 403 }
    );
  }

  try {
    const body = await req.json();
    const { action, customerId, email } = body;

    if (action !== "send_otp") {
      return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
    }

    const custSheet = await getSheet(SHEETS.WEB_CUSTOMERS);
    const rows = await custSheet.getRows();
    const row = rows.find(
      (r, idx) =>
        String(r.get("Customer_ID") || `CUS-${idx + 1}`) === String(customerId) ||
        (email &&
          String(r.get("Email") || "").trim().toLowerCase() ===
            String(email).trim().toLowerCase())
    );

    if (!row) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const otp = generateOtpCode();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    row.set("Reset_Token", otp);
    if (row.get("Reset_Expires") !== undefined) {
      row.set("Reset_Expires", expiresAt);
    }
    await row.save();

    return NextResponse.json({
      ok: true,
      otp,
      expiresAt,
      message: `OTP ${otp} generated for ${row.get("Email") || row.get("Full_Name")}`,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// Update enrollment or client status (Active / Suspended)
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!isAuthorized(session)) {
    return NextResponse.json(
      { error: !session ? "Unauthorized" : "Forbidden" },
      { status: !session ? 401 : 403 }
    );
  }

  try {
    const body = await req.json();

    // Client status update (e.g., Active / Suspended)
    if (body.target === "client") {
      const { customerId, status } = body;
      const custSheet = await getSheet(SHEETS.WEB_CUSTOMERS);
      const rows = await custSheet.getRows();
      const row = rows.find(
        (r, idx) => String(r.get("Customer_ID") || `CUS-${idx + 1}`) === String(customerId)
      );
      if (!row) {
        return NextResponse.json({ error: "Client not found" }, { status: 404 });
      }
      row.set("Status", String(status || "Active"));
      await row.save();
      return NextResponse.json({ ok: true });
    }

    // Enrollment update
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

// Permanently remove a client account from Web_Customers_TBL
export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!isAuthorized(session)) {
    return NextResponse.json(
      { error: !session ? "Unauthorized" : "Forbidden" },
      { status: !session ? 401 : 403 }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const customerId = searchParams.get("customerId") || "";
    const email = (searchParams.get("email") || "").trim().toLowerCase();

    if (!customerId && !email) {
      return NextResponse.json(
        { error: "customerId or email is required" },
        { status: 400 }
      );
    }

    const custSheet = await getSheet(SHEETS.WEB_CUSTOMERS);
    const rows = await custSheet.getRows();
    const row = rows.find(
      (r, idx) =>
        (customerId && String(r.get("Customer_ID") || `CUS-${idx + 1}`) === customerId) ||
        (email && String(r.get("Email") || "").trim().toLowerCase() === email)
    );

    if (!row) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    await row.delete();
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
