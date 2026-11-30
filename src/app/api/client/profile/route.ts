// src/app/api/client/profile/route.ts
import { NextResponse } from "next/server";
import {
  getServerClientSession,
  CLIENT_COOKIE_NAME,
  signClientSession,
} from "@/lib/client-auth";
import { getSheet, SHEETS } from "@/lib/google-sheets";

function isValidPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-()]/g, "");
  // Accepts Ethiopian (+2519..., 09..., +2517..., 07...) or international 8-15 digits
  return /^(\+?251|0)?[79]\d{8}$/.test(cleaned) || /^\+?\d{8,15}$/.test(cleaned);
}

export async function PATCH(req: Request) {
  try {
    const session = await getServerClientSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const fullName = String(body.fullName || "").trim();
    const phone = String(body.phone || "").trim();
    const city = String(body.city || "").trim();
    const address = String(body.address || "").trim();
    const avatarUrl = String(body.avatarUrl || "").trim();
    const about = String(body.about || "").trim();

    if (!fullName) {
      return NextResponse.json(
        { error: "Full name is required / ሙሉ ስም ግዴታ ነው።" },
        { status: 400 }
      );
    }

    if (!phone || !isValidPhone(phone)) {
      return NextResponse.json(
        {
          error:
            "Please enter a valid phone number / እባክዎ ትክክለኛ የስልክ ቁጥር ያስገቡ (ለምሳሌ 09... ወይም +2519...)።",
        },
        { status: 400 }
      );
    }

    const sheet = await getSheet(SHEETS.WEB_CUSTOMERS);
    if (!sheet) {
      return NextResponse.json(
        { error: "Web_Customers_TBL not found" },
        { status: 500 }
      );
    }

    const rows = await sheet.getRows();
    const row = rows.find(
      (r) =>
        String(r.get("Customer_ID") || "").trim() === session.customerId ||
        String(r.get("Email") || "").trim().toLowerCase() ===
          session.email.toLowerCase()
    );

    if (!row) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    row.set("Full_Name", fullName);
    row.set("Phone", phone);
    row.set("City", city);
    row.set("Address", address);

    // Optional columns if present in Web_Customers_TBL
    try {
      row.set("Avatar_URL", avatarUrl);
    } catch {
      /* column not yet created */
    }
    try {
      row.set("About", about);
    } catch {
      /* column not yet created */
    }

    await row.save();

    const newToken = signClientSession({
      customerId: session.customerId,
      fullName,
      email: session.email,
      phone,
      city,
    });

    const res = NextResponse.json({
      success: true,
      customer: {
        customerId: session.customerId,
        fullName,
        email: session.email,
        phone,
        city,
        address,
        avatarUrl,
        about,
      },
    });

    res.cookies.set(CLIENT_COOKIE_NAME, newToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === "production",
    });

    return res;
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to update profile" },
      { status: 500 }
    );
  }
}
