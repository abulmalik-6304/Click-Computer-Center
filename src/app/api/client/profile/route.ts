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

function isValidAvatarInput(avatarUrl: string): { ok: boolean; error?: string } {
  if (!avatarUrl) return { ok: true };

  // Prevent storing huge base64 data URLs directly inside Google Sheets cells
  if (avatarUrl.startsWith("data:image/")) {
    return {
      ok: false,
      error:
        "Please provide a direct image link (https://...) or upload to storage rather than pasting a raw base64 string. / እባክዎ የፎቶ ሊንክ (https://...) ያስገቡ።",
    };
  }

  if (avatarUrl.length > 2000) {
    return {
      ok: false,
      error: "Avatar URL is too long. / የፎቶ ሊንኩ በጣም ረጅም ነው።",
    };
  }

  const isHttpUrl = /^https?:\/\/.+/i.test(avatarUrl);
  const isRelativePath = avatarUrl.startsWith("/");
  if (!isHttpUrl && !isRelativePath) {
    return {
      ok: false,
      error:
        "Invalid photo URL. Use a valid link starting with https:// or /. / ትክክለኛ የፎቶ ሊንክ (https://...) ያስገቡ።",
    };
  }

  return { ok: true };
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

    const avatarCheck = isValidAvatarInput(avatarUrl);
    if (!avatarCheck.ok) {
      return NextResponse.json({ error: avatarCheck.error }, { status: 400 });
    }

    const sheet = await getSheet(SHEETS.WEB_CUSTOMERS);
    if (!sheet) {
      return NextResponse.json(
        { error: "Web_Customers_TBL not found" },
        { status: 500 }
      );
    }

    await sheet.loadHeaderRow();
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

    const headers = (sheet.headerValues || []).map((h) => String(h || "").trim());
    const hasAvatarCol = headers.some((h) => h.toLowerCase() === "avatar_url");
    const hasAboutCol = headers.some((h) => h.toLowerCase() === "about");

    if (hasAvatarCol) {
      row.set("Avatar_URL", avatarUrl);
    }
    if (hasAboutCol) {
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
        avatarUrl: hasAvatarCol ? avatarUrl : "",
        about: hasAboutCol ? about : "",
      },
      warnings: {
        missingAvatarColumn: !hasAvatarCol,
        missingAboutColumn: !hasAboutCol,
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
