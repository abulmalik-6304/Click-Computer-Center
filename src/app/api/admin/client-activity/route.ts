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

function getRowField(row: any, ...keys: string[]): string {
  for (const k of keys) {
    const val = row.get(k);
    if (val !== undefined && val !== null && String(val).trim() !== "") {
      return String(val).trim();
    }
  }
  return "";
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
      await custSheet.loadHeaderRow();
      const rows = await custSheet.getRows();

      customers = rows
        .map((r, idx) => {
          const customerId = getRowField(r, "Customer_ID", "ID", "Id") || `CUS-${idx + 1}`;
          const fullName = getRowField(r, "Full_Name", "Full Name", "Name");
          const email = getRowField(r, "Email", "Email_Address");
          const phone = getRowField(r, "Phone", "Phone_Number", "Mobile");
          const address = getRowField(r, "Address");
          const city = getRowField(r, "City");
          const status = getRowField(r, "Status") || "Active";
          const emailVerified = getRowField(r, "Email_Verified", "Verified");
          const resetToken = getRowField(r, "Reset_Token", "OTP", "Otp");
          const createdAt = getRowField(r, "Created_At", "Date");
          const lastLogin = getRowField(r, "Last_Login");
          const avatarUrl = getRowField(r, "Avatar_URL", "Avatar");
          const about = getRowField(r, "About", "Bio");

          // Read Password_Hash safely even if header appears more than once
          let passwordHash = getRowField(r, "Password_Hash");
          const rawCells: unknown[] | undefined = (r as any)._rawData;
          if (!passwordHash && Array.isArray(rawCells) && Array.isArray(custSheet.headerValues)) {
            custSheet.headerValues.forEach((h, colIdx) => {
              if (String(h || "").trim().toLowerCase() === "password_hash") {
                const cellVal = String(rawCells[colIdx] ?? "").trim();
                if (cellVal) passwordHash = cellVal;
              }
            });
          }

          return {
            id: customerId,
            fullName,
            email,
            phone,
            address,
            city,
            status,
            emailVerified,
            hasPassword: Boolean(passwordHash),
            passwordPreview: passwordHash ? "•••••••• (Hashed)" : "Not Set",
            activeOtp: resetToken,
            createdAt,
            lastLogin,
            avatarUrl,
            about,
          };
        })
        .filter((c) => Boolean(c.email || c.fullName || c.phone));
    } catch (err) {
      console.error("Failed reading Web_Customers_TBL:", err);
      customers = [];
    }

    let enrollments: any[] = [];
    try {
      const trainSheet = await getSheet(SHEETS.TRAINING);
      await trainSheet.loadHeaderRow();
      const rows = await trainSheet.getRows();
      enrollments = rows
        .map((r, idx) => ({
          id: getRowField(r, "Training_ID", "Enrollment_ID", "ID") || `TRN-${idx + 1}`,
          studentName: getRowField(r, "Full_Name", "Student_Name", "Name"),
          email: getRowField(r, "Email").toLowerCase(),
          phone: getRowField(r, "Phone").replace(/\s+/g, ""),
          courseName: getRowField(r, "Course_Name", "Course", "Title"),
          schedule: getRowField(r, "Schedule", "Batch"),
          feePaid: Number(
            getRowField(r, "Fee_Paid", "Paid_Amount", "Amount_Paid", "Amount", "Fee") || 0
          ),
          paymentStatus: getRowField(r, "Payment_Status") || "Pending",
          status: getRowField(r, "Status") || "Enrolled",
          notes: getRowField(r, "Notes"),
          date: getRowField(r, "Date", "Created_At"),
        }))
        .reverse();
    } catch {
      enrollments = [];
    }

    let digitalOrders: any[] = [];
    try {
      const digSheet = await getSheet("Digital_Orders_TBL");
      await digSheet.loadHeaderRow();
      const rows = await digSheet.getRows();
      digitalOrders = rows
        .map((r, idx) => ({
          id: getRowField(r, "Order_ID", "ID") || `DIG-${idx + 1}`,
          productTitle: getRowField(r, "Product_Title", "Item_Name", "Product"),
          customerName: getRowField(r, "Customer_Name", "Full_Name"),
          customerPhone: getRowField(r, "Customer_Phone", "Phone").replace(/\s+/g, ""),
          customerEmail: getRowField(r, "Customer_Email", "Email").toLowerCase(),
          amount: Number(getRowField(r, "Payment_Amount", "Price", "Amount") || 0),
          paymentReference: getRowField(r, "Payment_Reference", "Reference"),
          status: getRowField(r, "Status") || "pending",
          createdAt: getRowField(r, "Created_At", "Date"),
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
    await custSheet.loadHeaderRow();
    const rows = await custSheet.getRows();
    const row = rows.find(
      (r, idx) =>
        getRowField(r, "Customer_ID", "ID") === String(customerId) ||
        `CUS-${idx + 1}` === String(customerId) ||
        (email && getRowField(r, "Email").toLowerCase() === String(email).trim().toLowerCase())
    );

    if (!row) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const otp = generateOtpCode();
    row.set("Reset_Token", otp);
    await row.save();

    const targetLabel = getRowField(row, "Email", "Full_Name") || "Client";

    return NextResponse.json({
      ok: true,
      otp,
      message: `OTP ${otp} generated for ${targetLabel}`,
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

    if (body.target === "client") {
      const { customerId, status } = body;
      const custSheet = await getSheet(SHEETS.WEB_CUSTOMERS);
      await custSheet.loadHeaderRow();
      const rows = await custSheet.getRows();
      const row = rows.find(
        (r, idx) =>
          getRowField(r, "Customer_ID", "ID") === String(customerId) ||
          `CUS-${idx + 1}` === String(customerId)
      );
      if (!row) {
        return NextResponse.json({ error: "Client not found" }, { status: 404 });
      }
      row.set("Status", String(status || "Active"));
      await row.save();
      return NextResponse.json({ ok: true });
    }

    const { id, paymentStatus, status, feePaid, notes } = body;
    if (!id) {
      return NextResponse.json({ error: "Enrollment ID required" }, { status: 400 });
    }

    const trainSheet = await getSheet(SHEETS.TRAINING);
    await trainSheet.loadHeaderRow();
    const rows = await trainSheet.getRows();
    const row = rows.find(
      (r, idx) =>
        getRowField(r, "Training_ID", "Enrollment_ID", "ID") === String(id) ||
        `TRN-${idx + 1}` === String(id)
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
    await custSheet.loadHeaderRow();
    const rows = await custSheet.getRows();
    const row = rows.find(
      (r, idx) =>
        (customerId &&
          (getRowField(r, "Customer_ID", "ID") === customerId ||
            `CUS-${idx + 1}` === customerId)) ||
        (email && getRowField(r, "Email").toLowerCase() === email)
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
