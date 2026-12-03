// src/app/api/client/signup/route.ts
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { getSheet, SHEETS } from "@/lib/google-sheets";
import { CLIENT_COOKIE_NAME, signClientSession } from "@/lib/client-auth";

function isValidPhoneNumber(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-()]/g, "");
  return (
    /^(\+?251|0)?[79]\d{8}$/.test(cleaned) || /^\+?\d{8,15}$/.test(cleaned)
  );
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const phone = String(body.phone || "").trim();
    const address = String(body.address || "").trim();
    const city = String(body.city || "").trim();

    if (!fullName || !email || !password) {
      return NextResponse.json(
        {
          error:
            "Full name, email, and password are required / ሙሉ ስም፣ ኢሜይል እና የይለፍ ቃል ግዴታ ናቸው።",
        },
        { status: 400 }
      );
    }

    if (!phone || !isValidPhoneNumber(phone)) {
      return NextResponse.json(
        {
          error:
            "Please enter a valid phone number / እባክዎ ትክክለኛ የስልክ ቁጥር ያስገቡ (ለምሳሌ 0912345678 ወይም +251912345678)።",
        },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        {
          error:
            "Password must be at least 6 characters / የይለፍ ቃል ቢያንስ 6 ፊደላት መሆን አለበት።",
        },
        { status: 400 }
      );
    }

    const sheet = await getSheet(SHEETS.WEB_CUSTOMERS);
    if (!sheet) {
      return NextResponse.json(
        { error: "Web_Customers_TBL sheet not found." },
        { status: 500 }
      );
    }

    const rows = await sheet.getRows();
    const existing = rows.find(
      (r) => String(r.get("Email") || "").trim().toLowerCase() === email
    );

    if (existing) {
      return NextResponse.json(
        {
          error:
            "An account with this email already exists / በዚህ ኢሜይል የተመዘገበ አካውንት አለ፤ እባክዎ ይግቡ።",
        },
        { status: 409 }
      );
    }

    const customerId = `CLT-${Date.now().toString(36).toUpperCase()}-${Math.floor(
      100 + Math.random() * 900
    )}`;
    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(24).toString("hex");
    const nowIso = new Date().toISOString();

    await sheet.addRow({
      Customer_ID: customerId,
      Full_Name: fullName,
      Email: email,
      Password_Hash: passwordHash,
      Phone: phone,
      Address: address,
      City: city,
      Status: "Active",
      Email_Verified: "No",
      Verification_Token: verificationToken,
      Reset_Token: "",
      Created_At: nowIso,
      Last_Login: nowIso,
    });

    const token = signClientSession({
      customerId,
      fullName,
      email,
      phone,
      city,
    });

    const res = NextResponse.json(
      {
        success: true,
        ok: true,
        customer: { customerId, fullName, email, phone, city },
      },
      { status: 201 }
    );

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
    console.error("Client Signup Error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to create client account." },
      { status: 500 }
    );
  }
}
