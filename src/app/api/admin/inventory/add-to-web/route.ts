// src/app/api/admin/inventory/add-to-web/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSheet, SHEETS } from "@/lib/google-sheets";
import { normalizeRole } from "@/lib/roles";

export const revalidate = 0;
export const dynamic = "force-dynamic";

const WEB_PRODUCTS_SHEET = "Web_Products_TBL";

function isTruthy(val: unknown): boolean {
  const s = String(val ?? "").trim().toLowerCase();
  return s === "true" || s === "1" || s === "yes" || s === "active";
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sheet = await getSheet(WEB_PRODUCTS_SHEET);
    const rows = await sheet.getRows();
    const webItemIds = rows
      .filter((r) => isTruthy(r.get("Show_On_Web")))
      .map((r) => String(r.get("Item_ID") || "").trim())
      .filter(Boolean);

    return NextResponse.json({ ok: true, webItemIds });
  } catch (e: any) {
    if (String(e?.message || "").toLowerCase().includes("not found")) {
      return NextResponse.json({ ok: true, webItemIds: [] });
    }
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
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
    const { itemId, displayPrice, displayName, description, action } = body;

    if (!itemId) {
      return NextResponse.json({ error: "Item ID required" }, { status: 400 });
    }

    const sheet = await getSheet(WEB_PRODUCTS_SHEET);
    const rows = await sheet.getRows();
    const existing = rows.find(
      (r) => String(r.get("Item_ID") || "").trim() === String(itemId).trim()
    );

    if (action === "remove" || action === "hide") {
      if (!existing) {
        return NextResponse.json({ ok: true, removed: true });
      }
      if (action === "hide") {
        existing.set("Show_On_Web", "FALSE");
        await existing.save();
        return NextResponse.json({
          ok: true,
          id: String(existing.get("Web_Product_ID") || ""),
          hidden: true,
        });
      }
      await existing.delete();
      return NextResponse.json({
        ok: true,
        id: String(existing.get("Web_Product_ID") || ""),
        removed: true,
      });
    }

    const invSheet = await getSheet(SHEETS.INVENTORY);
    const invRows = await invSheet.getRows();
    const inv = invRows.find(
      (r) => String(r.get("Item_ID") || "").trim() === String(itemId).trim()
    );
    if (!inv) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    const invObj = inv.toObject() as any;

    if (existing) {
      existing.set("Show_On_Web", "TRUE");
      if (displayPrice !== undefined) {
        existing.set("Display_Price", Number(displayPrice));
      }
      if (displayName) {
        existing.set("Display_Name", displayName);
      }
      if (description !== undefined) {
        existing.set("Web_Description", description);
      }
      if (!String(existing.get("Web_Image") || "").trim() && invObj.Item_Image) {
        existing.set("Web_Image", String(invObj.Item_Image));
      }
      await existing.save();
      return NextResponse.json({
        ok: true,
        id: String(existing.get("Web_Product_ID") || ""),
        updated: true,
      });
    }

    const existingIds = rows
      .map((r) => String(r.get("Web_Product_ID") || ""))
      .filter((id) => id.startsWith("WEB-"));
    const maxNum = existingIds.reduce((max, id) => {
      const n = Number(id.replace("WEB-", ""));
      return isNaN(n) ? max : Math.max(max, n);
    }, 0);
    const newId = `WEB-${String(maxNum + 1).padStart(4, "0")}`;

    await sheet.addRow({
      Web_Product_ID: newId,
      Item_ID: String(itemId).trim(),
      Display_Name: displayName || String(invObj.Item_Name || ""),
      Display_Price: Number(displayPrice ?? invObj.Selling_Price ?? 0),
      Show_On_Web: "TRUE",
      Featured: "FALSE",
      Web_Description: description || "",
      Web_Image: String(invObj.Item_Image || ""),
      Display_Order: 999,
      Added_At: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, id: newId, created: true });
  } catch (e: any) {
    console.error("Add/Remove web error:", e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = normalizeRole((session.user as any)?.role);
  if (role !== "owner" && role !== "manager") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    let itemId = searchParams.get("itemId") || "";
    let webProductId = searchParams.get("webProductId") || "";

    if (!itemId && !webProductId) {
      const body = await req.json().catch(() => ({}));
      itemId = String(body.itemId || "");
      webProductId = String(body.webProductId || "");
    }

    if (!itemId && !webProductId) {
      return NextResponse.json(
        { error: "itemId or webProductId required" },
        { status: 400 }
      );
    }

    const sheet = await getSheet(WEB_PRODUCTS_SHEET);
    const rows = await sheet.getRows();
    const row = rows.find((r) => {
      if (webProductId) {
        return String(r.get("Web_Product_ID") || "").trim() === webProductId.trim();
      }
      return String(r.get("Item_ID") || "").trim() === itemId.trim();
    });

    if (!row) {
      return NextResponse.json({ error: "Web product not found" }, { status: 404 });
    }

    await row.delete();
    return NextResponse.json({ ok: true, deleted: true });
  } catch (e: any) {
    console.error("Delete web product error:", e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
