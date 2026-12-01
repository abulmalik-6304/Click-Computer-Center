// src/app/store/page.tsx
import { LanguageProvider } from "@/components/public/LanguageProvider";
import PublicNav from "@/components/public/PublicNav";
import PublicFooter from "@/components/public/PublicFooter";
import StoreClient from "./StoreClient";
import { getSheet, SHEETS } from "@/lib/google-sheets";
import { calculateAllStock } from "@/lib/inventory-stock";

export const revalidate = 60;
export const dynamic = "force-dynamic";

function isFlagTrue(val: unknown): boolean {
  const s = String(val ?? "").trim().toLowerCase();
  return s === "true" || s === "1" || s === "yes";
}

async function getStoreProducts() {
  try {
    const webSheet = await getSheet("Web_Products_TBL");
    const webRows = await webSheet.getRows();
    const webProducts = webRows.map((r) => r.toObject() as any);

    const invSheet = await getSheet(SHEETS.INVENTORY);
    const invRows = await invSheet.getRows();
    const invMap: Record<string, any> = {};
    for (const r of invRows) {
      const o = r.toObject() as any;
      const key = String(o.Item_ID || "").trim();
      if (key) invMap[key] = o;
    }

    let stockMap: Record<string, { currentStock?: number }> = {};
    try {
      stockMap = (await calculateAllStock()) || {};
    } catch {
      stockMap = {};
    }

    const products = webProducts
      .filter((w) => isFlagTrue(w.Show_On_Web))
      .map((w) => {
        const itemId = String(w.Item_ID || "").trim();
        const inv = invMap[itemId] || {};
        const calcStock = stockMap[itemId]?.currentStock;
        const resolvedStock =
          typeof calcStock === "number"
            ? calcStock
            : Number(inv.Stock_Quantity ?? 1);

        const rawDisplayPrice = w.Display_Price;
        const hasCustomPrice =
          rawDisplayPrice !== undefined &&
          rawDisplayPrice !== null &&
          String(rawDisplayPrice).trim() !== "";
        const price = hasCustomPrice
          ? Number(rawDisplayPrice)
          : Number(inv.Selling_Price || 0);

        return {
          id: String(w.Web_Product_ID || itemId || "").trim(),
          itemId,
          name: String(w.Display_Name || inv.Item_Name || "").trim(),
          price: Number.isNaN(price) ? 0 : price,
          description: String(
            w.Web_Description || inv.Description || ""
          ).trim(),
          image: String(w.Web_Image || inv.Item_Image || "").trim(),
          category: String(inv.Category || "General").trim(),
          code: String(inv.Item_Code || "").trim(),
          unitType: String(inv.Unit_Type || "pcs").trim(),
          stock: Number.isNaN(resolvedStock) ? 0 : resolvedStock,
          featured: isFlagTrue(w.Featured),
          displayOrder: Number(w.Display_Order ?? 999),
          addedAt: String(w.Added_At || "").trim(),
        };
      })
      .filter((p) => p.name);

    products.sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (a.displayOrder !== b.displayOrder) {
        return a.displayOrder - b.displayOrder;
      }
      return a.name.localeCompare(b.name);
    });

    const categories = Array.from(
      new Set(products.map((p) => p.category).filter(Boolean))
    );
    return { products, categories };
  } catch (e) {
    console.error("Store page products load error:", e);
    return { products: [], categories: [] };
  }
}

export default async function StorePage() {
  const data = await getStoreProducts();

  return (
    <LanguageProvider>
      <PublicNav />
      <StoreClient
        initialProducts={data.products}
        categories={data.categories}
      />
      <PublicFooter />
    </LanguageProvider>
  );
}
