// src/app/store/page.tsx
import { LanguageProvider } from "@/components/public/LanguageProvider";
import PublicNav from "@/components/public/PublicNav";
import PublicFooter from "@/components/public/PublicFooter";
import StoreClient from "./StoreClient";
import { getSheet, SHEETS } from "@/lib/google-sheets";

export const revalidate = 60;
export const dynamic = "force-dynamic";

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
      invMap[String(o.Item_ID || "")] = o;
    }

    const products = webProducts
      .filter((w) => String(w.Show_On_Web || "").toUpperCase() === "TRUE")
      .map((w) => {
        const inv = invMap[String(w.Item_ID || "")] || {};
        return {
          id: String(w.Web_Product_ID || w.Item_ID || ""),
          itemId: String(w.Item_ID || ""),
          name: String(w.Display_Name || inv.Item_Name || ""),
          price: Number(w.Display_Price || inv.Selling_Price || 0),
          description: String(w.Web_Description || inv.Description || ""),
          image: String(w.Web_Image || inv.Item_Image || ""),
          category: String(inv.Category || "General"),
          stock: Number(inv.Stock_Quantity ?? 1),
          featured: String(w.Featured || "").toUpperCase() === "TRUE",
          displayOrder: Number(w.Display_Order || 999),
        };
      })
      .filter((p) => p.name);

    products.sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (a.displayOrder !== b.displayOrder) return a.displayOrder - b.displayOrder;
      return a.name.localeCompare(b.name);
    });

    const categories = Array.from(new Set(products.map((p) => p.category)));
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
