// src/app/api/client/me/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getSheet, SHEETS } from "@/lib/google-sheets";
import { ensureInstructorsSheet } from "@/lib/web-courses";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const cookieEmail = req.cookies.get("client_email")?.value || "";
    const clientAuth = req.cookies.get("client_auth")?.value || "";

    if (!clientAuth || !cookieEmail) {
      return NextResponse.json({ authenticated: false });
    }

    const email = cookieEmail.toLowerCase().trim();

    // 1. የደንበኛ መረጃ
    const usersSheet = await getSheet(SHEETS.USERS);
    const userRows = await usersSheet.getRows();
    const userRow = userRows.find(
      (r) => String(r.get("User_Email") || "").toLowerCase().trim() === email
    );

    if (!userRow) {
      return NextResponse.json({ authenticated: false });
    }

    const userObj = userRow.toObject() as any;
    const customer = {
      fullName: String(userObj.User_Name || userObj.Full_Name || ""),
      email: String(userObj.User_Email || email),
      phone: String(userObj.Phone || userObj.User_Phone || ""),
      image: String(userObj.Profile_Picture || userObj.Photo_URL || ""),
    };

    // ✅ አሰልጣኝ መሆን ማረጋገጫ
    let isInstructor = false;
    try {
      const instSheet = await ensureInstructorsSheet();
      const instRows = await instSheet.getRows();
      const instRow = instRows.find(
        (r) => String(r.get("Email") || "").toLowerCase().trim() === email
      );
      if (instRow) {
        const status = String(instRow.get("Status") || "").toLowerCase();
        isInstructor = status === "active" || status === "approved";
      }
    } catch {
      /* skip */
    }

    return NextResponse.json({
      authenticated: true,
      customer: { ...customer, isInstructor },
    });
  } catch (e: any) {
    return NextResponse.json(
      { authenticated: false, error: e.message },
      { status: 500 }
    );
  }
}
