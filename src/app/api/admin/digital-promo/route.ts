// src/app/api/admin/digital-promo/route.ts
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { getSheet, getDoc } from "@/lib/google-sheets";
import { normalizeRole } from "@/lib/roles";

const PROMO_ID = "DIGITAL_PROMO_GIF";
const SHEET_NAME = "Home_Posters_TBL";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sheet = await getSheet(SHEET_NAME);
    const rows = await sheet.getRows();
    const matched = rows.find((r) => {
      const o = r.toObject() as any;
      return (
        String(o.Poster_ID || "").trim().toUpperCase() === PROMO_ID ||
        String(o.Title || "").trim().toUpperCase() === PROMO_ID
      );
    });

    if (!matched) {
      return NextResponse.json({
        promo: {
          id: PROMO_ID,
          title: "Digital Store Promo",
          imageUrl: "/digital-promo.gif",
          linkUrl: "/store/digital",
          active: true,
        },
      });
    }

    const o = matched.toObject() as any;
    return NextResponse.json({
      promo: {
        id: PROMO_ID,
        title: String(o.Title || "Digital Store Promo"),
        imageUrl: String(o.Image_Url || "/digital-promo.gif"),
        linkUrl: String(o.Link_Url || "/store/digital"),
        active: String(o.Active ?? "TRUE").toUpperCase() !== "FALSE",
      },
    });
  } catch {
    return NextResponse.json({
      promo: {
        id: PROMO_ID,
        title: "Digital Store Promo",
        imageUrl: "/digital-promo.gif",
        linkUrl: "/store/digital",
        active: true,
      },
    });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = normalizeRole((session.user as any)?.role);
  if (role !== "owner" && role !== "manager") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const imageUrl = String(body.imageUrl || "").trim();
    const title = String(body.title || "Digital Store Promo").trim();
    const linkUrl = String(body.linkUrl || "/store/digital").trim();
    const active = Boolean(body.active);

    if (active && !imageUrl) {
      return NextResponse.json(
        { error: "Please provide or upload a GIF / Image." },
        { status: 400 }
      );
    }

    let sheet;
    try {
      sheet = await getSheet(SHEET_NAME);
    } catch {
      const doc = await getDoc();
      sheet = await doc.addSheet({
        title: SHEET_NAME,
        headerValues: [
          "Poster_ID",
          "Title",
          "Subtitle",
          "Image_Url",
          "Link_Url",
          "Active",
          "Display_Order",
        ],
      });
    }

    const rows = await sheet.getRows();
    const existingRow = rows.find((r) => {
      const o = r.toObject() as any;
      return (
        String(o.Poster_ID || "").trim().toUpperCase() === PROMO_ID ||
        String(o.Title || "").trim().toUpperCase() === PROMO_ID
      );
    });

    const payload = {
      Poster_ID: PROMO_ID,
      Title: title || "Digital Store Promo",
      Subtitle: "",
      Image_Url: imageUrl || "/digital-promo.gif",
      Link_Url: linkUrl || "/store/digital",
      Active: active ? "TRUE" : "FALSE",
      Display_Order: 99,
    };

    if (existingRow) {
      existingRow.assign(payload);
      await existingRow.save();
    } else {
      await sheet.addRow(payload);
    }

    revalidatePath("/store/digital");
    revalidatePath("/");

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message || "Failed to save promo" },
      { status: 500 }
    );
  }
}
