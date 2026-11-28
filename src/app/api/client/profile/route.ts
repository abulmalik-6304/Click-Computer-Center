// src/app/api/client/profile/route.ts
import { NextResponse } from "next/server";
import { getServerClientSession, CLIENT_COOKIE_NAME, signClientSession } from "@/lib/client-auth";
import { getSheet } from "@/lib/google-sheets";

export async function PATCH(req: Request) {
  try {
    const session = await getServerClientSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const fullName = String(body.fullName || "").trim();
    const phone = String(body.phone || "").trim();
    const address = String(body.address || "").trim();
    const city = String(body.city || "").trim();

    if (!fullName) {
      return NextResponse.json({ error: "Full name is required." }, { status: 400 });
    }

    const sheet = await getSheet("Web_Customers_TBL");
    if (!sheet) {
      return NextResponse.json({ error: "Sheet not found" }, { status: 500 });
    }

    const rows = await sheet.getRows();
    const row = rows.find(
      (r) =>
        String(r.get("Customer_ID") || "").trim() === session.customerId ||
        String(r.get("Email") || "").trim().toLowerCase() === session.email.toLowerCase()
    );

    if (!row) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    row.set("Full_Name", fullName);
    row.set("Phone", phone);
    row.set("Address", address);
    row.set("City", city);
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
        address,
        city,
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
