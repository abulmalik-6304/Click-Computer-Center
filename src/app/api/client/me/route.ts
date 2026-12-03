// src/app/api/client/me/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getSheet } from "@/lib/google-sheets";
import { ensureInstructorsSheet } from "@/lib/web-courses";
import {
  CLIENT_COOKIE_NAME,
  verifyClientSession,
} from "@/lib/client-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    // ✅ 1. Session cookie አንብብ (httpOnly ስለሆነ በእጅ ማንበብ አይቻልም — verify ያስፈልጋል)
    const sessionCookie = req.cookies.get(CLIENT_COOKIE_NAME)?.value || "";
    const authFlag = req.cookies.get("client_auth")?.value || "";
    const emailCookie = req.cookies.get("client_email")?.value || "";

    let email = "";

    // ✅ 2. Session cookie ካለ verify አድርግ
    if (sessionCookie) {
      const session = verifyClientSession(sessionCookie);
      if (session?.email) {
        email = session.email.toLowerCase().trim();
      }
    }

    // ✅ 3. Fallback — email cookie
    if (!email && authFlag === "true" && emailCookie) {
      email = emailCookie.toLowerCase().trim();
    }

    if (!email) {
      return NextResponse.json({ authenticated: false });
    }

    // ✅ 4. Web_Customers_TBL ውስጥ ፈልግ
    let customer: any = null;
    try {
      const webSheet = await getSheet("Web_Customers_TBL");
      const webRows = await webSheet.getRows();
      const webRow = webRows.find(
        (r) => String(r.get("Email") || "").trim().toLowerCase() === email
      );
      if (webRow) {
        const o = webRow.toObject() as any;
        customer = {
          customerId: String(o.Customer_ID || ""),
          fullName: String(o.Full_Name || o.FullName || ""),
          email: String(o.Email || email),
          phone: String(o.Phone || ""),
          city: String(o.City || ""),
          image: String(o.Profile_Picture || o.Photo_URL || ""),
        };
      }
    } catch {
      /* skip */
    }

    if (!customer) {
      return NextResponse.json({ authenticated: false });
    }

    // ✅ 5. አሰልጣኝ መሆን ማረጋገጫ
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
