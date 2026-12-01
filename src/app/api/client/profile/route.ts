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
  return /^(\+?251|0)?[79]\d{8}$/.test(cleaned) || /^\+?\d{8,15}$/.test(cleaned);
}

function isSafeAvatarUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith("data:image/")) return false;
  return /^https?:\/\/.+/i.test(url) || url.startsWith("/");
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

    if (!isSafeAvatarUrl(avatarUrl)) {
      return NextResponse.json(
        {
          error:
            "Please upload a photo so a valid https:// link is saved / እባክዎ ፎቶውን ይስቀሉ።",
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

    await sheet.loadHeaderRow();
    let headers = (sheet.headerValues || []).map((h) => String(h || "").trim());

    const hasAvatarCol = headers.some((h) => h.toLowerCase() === "avatar_url");
    const hasAboutCol = headers.some((h) => h.toLowerCase() === "about");

    const missingHeaders: string[] = [];
    if (!hasAvatarCol) missingHeaders.push("Avatar_URL");
    if (!hasAboutCol) missingHeaders.push("About");

    if (missingHeaders.length > 0) {
      await sheet.setHeaderRow([...headers, ...missingHeaders]);
      await sheet.loadHeaderRow();
      headers = (sheet.headerValues || []).map((h) => String(h || "").trim());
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

    if (headers.some((h) => h.toLowerCase() === "avatar_url")) {
      row.set("Avatar_URL", avatarUrl);
    }
    if (headers.some((h) => h.toLowerCase() === "about")) {
      row.set("About", about);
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
