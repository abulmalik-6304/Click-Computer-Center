// src/app/api/client/login/route.ts
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getSheet } from "@/lib/google-sheets";
import { CLIENT_COOKIE_NAME, signClientSession } from "@/lib/client-auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const sheet = await getSheet("Web_Customers_TBL");
    if (!sheet) {
      return NextResponse.json(
        { error: "Web_Customers_TBL sheet not found." },
        { status: 500 }
      );
    }

    const rows = await sheet.getRows();
    const userRow = rows.find(
      (r) => String(r.get("Email") || "").trim().toLowerCase() === email
    );

    if (!userRow) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const status = String(userRow.get("Status") || "Active").trim().toLowerCase();
    if (status === "suspended" || status === "inactive" || status === "blocked") {
      return NextResponse.json(
        { error: `Your account is ${status}. Please contact support.` },
        { status: 403 }
      );
    }

    const storedHash = String(userRow.get("Password_Hash") || "");
    let isValid = false;
    if (storedHash.startsWith("$2a$") || storedHash.startsWith("$2b$")) {
      isValid = await bcrypt.compare(password, storedHash);
    } else {
      isValid = password === storedHash;
    }

    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const customerId = String(userRow.get("Customer_ID") || "").trim();
    const fullName = String(userRow.get("Full_Name") || email).trim();
    const phone = String(userRow.get("Phone") || "").trim();
    const city = String(userRow.get("City") || "").trim();

    try {
      userRow.set("Last_Login", new Date().toISOString());
      await userRow.save();
    } catch {
      /* ignore */
    }

    const token = signClientSession({
      customerId,
      fullName,
      email,
      phone,
      city,
    });

    const res = NextResponse.json({
      success: true,
      ok: true,
      customer: { customerId, fullName, email, phone, city },
    });

    // ✅ 1. ዋናው session cookie
    res.cookies.set(CLIENT_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === "production",
    });

    // ✅ 2. ኢሜይል cookie (ለ me/route.ts)
    res.cookies.set("client_email", email, {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === "production",
    });

    // ✅ 3. የሎግ ኢን ምልክት cookie (ለ PublicNav)
    res.cookies.set("client_auth", "true", {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === "production",
    });

    return res;
  } catch (err: any) {
    console.error("Client Login Error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to sign in." },
      { status: 500 }
    );
  }
}
