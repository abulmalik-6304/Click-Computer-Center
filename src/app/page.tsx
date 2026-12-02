// src/app/page.tsx
import { LanguageProvider } from "@/components/public/LanguageProvider";
import PublicNav from "@/components/public/PublicNav";
import PublicFooter from "@/components/public/PublicFooter";
import Hero from "@/components/public/Hero";
import DigitalProductsPreview from "@/components/public/DigitalProductsPreview";
import PhysicalProductsPreview from "@/components/public/PhysicalProductsPreview";
import ProductSidebar from "@/components/public/ProductSidebar";
import HomepageInteractiveShell from "@/components/public/HomepageInteractiveShell";
import Link from "next/link";
import { BUSINESS_INFO, HOMEPAGE_STATS } from "@/lib/public-constants";
import { getSheet, SHEETS } from "@/lib/google-sheets";
import { toDriveImageUrl } from "@/lib/drive-url";

export const revalidate = 60;
export const dynamic = "force-dynamic";

interface DigitalPromoBanner {
  title: string;
  imageUrl: string;
  linkUrl: string;
  active: boolean;
}

async function getHomeData() {
  try {
    // 1. Posters + Separate Digital Promo GIF
    let posters: any[] = [];
    let digitalPromo: DigitalPromoBanner | null = null;

    try {
      const posterSheet = await getSheet("Home_Posters_TBL");
      const pRows = await posterSheet.getRows();

      const allMapped = pRows.map((r) => {
        const o = r.toObject() as any;
        return {
          id: String(o.Poster_ID || "").trim(),
          title: String(o.Title || "").trim(),
          subtitle: String(o.Subtitle || "").trim(),
          imageUrl: String(o.Image_Url || "").trim(),
          linkUrl: String(o.Link_Url || "/store/digital").trim(),
          active: String(o.Active ?? "TRUE").toUpperCase() !== "FALSE",
          displayOrder: Number(o.Display_Order || 1),
        };
      });

      const promoRow = allMapped.find(
        (p) =>
          p.id.toUpperCase() === "DIGITAL_PROMO_GIF" ||
          p.title.toUpperCase() === "DIGITAL_PROMO_GIF"
      );

      if (promoRow && promoRow.active && promoRow.imageUrl) {
        digitalPromo = {
          title: promoRow.title || "Digital Store Promo",
          imageUrl: toDriveImageUrl(promoRow.imageUrl),
          linkUrl: promoRow.linkUrl || "/store/digital",
          active: true,
        };
      }

      posters = allMapped
        .filter(
          (p) =>
            p.id.toUpperCase() !== "DIGITAL_PROMO_GIF" &&
            p.title.toUpperCase() !== "DIGITAL_PROMO_GIF" &&
            p.imageUrl &&
            p.active
        )
        .sort((a, b) => a.displayOrder - b.displayOrder);
    } catch {
      posters = [];
      digitalPromo = null;
    }

    // 2. Digital Products (active & showOnWeb)
    let digital: any[] = [];
    try {
      const digSheet = await getSheet("Digital_Products_TBL");
      const dRows = await digSheet.getRows();
      digital = dRows
        .map((r) => {
          const o = r.toObject() as any;
          return {
            id: String(o.Product_ID || ""),
            title: String(o.Title || ""),
            description: String(o.Description || ""),
            price: Number(o.Price || 0),
            category: String(o.Category || "other"),
            thumbnailImage: String(o.Thumbnail_Image || ""),
            fileSize: Number(o.File_Size || 0),
            fileType: String(o.File_Type || ""),
            featured: String(o.Featured || "").toUpperCase() === "TRUE",
            showOnWeb: String(o.Show_On_Web || "").toUpperCase() === "TRUE",
            status: String(o.Status || "").toLowerCase(),
          };
        })
        .filter((p) => p.showOnWeb && p.status === "active" && p.title)
        .slice(0, 12);
    } catch {
      digital = [];
    }

    // 3. Physical Products (from Web_Products_TBL + Inventory_TBL)
    let physical: any[] = [];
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

      physical = webProducts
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
        .filter((p) => p.name)
        .slice(0, 16);
    } catch {
      physical = [];
    }

    return { posters, digitalPromo, digital, physical };
  } catch {
    return { posters: [], digitalPromo: null, digital: [], physical: [] };
  }
}

export default async function HomePage() {
  const { posters, digitalPromo, digital, physical } = await getHomeData();

  return (
    <LanguageProvider>
      <HomepageInteractiveShell>
        <PublicNav />

        {/* HERO + SIDEBAR (Matched to Click Computer Blue & Orange Brand) */}
        <section className="bg-gradient-to-br from-slate-950 via-sky-950 to-blue-950 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
            <div className="grid lg:grid-cols-3 gap-6 items-start">
              <div className="lg:col-span-2">
                <Hero posters={posters} />
              </div>
              <div className="lg:col-span-1">
                <ProductSidebar products={physical} />
              </div>
            </div>
          </div>
        </section>

        {/* 1. TOP: DIGITAL PRODUCTS (Animated by Category) */}
        {digital.length > 0 && <DigitalProductsPreview products={digital} />}

        {/* 2. BOTTOM: PHYSICAL PRODUCTS (Animated by Category) */}
        {physical.length > 0 && <PhysicalProductsPreview products={physical} />}

        {/* STATS */}
        <section className="bg-white py-14 border-t border-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-center">
              {HOMEPAGE_STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70"
                >
                  <div className="text-4xl mb-2">{stat.icon}</div>
                  <div className="text-3xl font-extrabold text-sky-700">
                    {stat.value}
                  </div>
                  <div className="text-sm font-medium text-slate-600 mt-1">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* BOTTOM PROMO GIF BANNER (Only when Active in Admin) */}
        {digitalPromo?.active && digitalPromo.imageUrl && (
          <section className="bg-slate-50 py-8 border-t border-slate-200/70">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
              <Link
                href={digitalPromo.linkUrl || "/store/digital"}
                className="block relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 shadow-md group"
              >
                <img
                  src={digitalPromo.imageUrl}
                  alt={digitalPromo.title || "Digital Store Promotion"}
                  className="w-full h-36 sm:h-48 object-cover group-hover:scale-[1.01] transition-transform duration-300"
                />
                <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-black/65 backdrop-blur-sm text-[11px] font-bold text-amber-300 border border-white/15">
                  ✨ PROMO
                </span>
              </Link>
            </div>
          </section>
        )}

        {/* CTA */}
        <section className="bg-gradient-to-r from-sky-700 via-blue-800 to-slate-950 py-14">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-white">
            <h2 className="text-3xl sm:text-4xl font-extrabold mb-3">
              Ready to Get Started?
            </h2>
            <p className="text-base sm:text-lg text-sky-100 mb-8">
              Visit us in {BUSINESS_INFO.city} or reach out today.
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <a
                href={BUSINESS_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 bg-white text-sky-800 font-bold rounded-xl hover:bg-sky-50 transition shadow-sm"
              >
                💬 WhatsApp Us
              </a>
              <a
                href={`tel:${BUSINESS_INFO.phone1.replace(/\s/g, "")}`}
                className="px-6 py-3 bg-sky-900/60 backdrop-blur text-white font-semibold rounded-xl border border-white/20 hover:bg-sky-900/80 transition"
              >
                📞 {BUSINESS_INFO.phone1}
              </a>
              <Link
                href="/contact"
                className="px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl transition shadow-sm"
              >
                Contact Form →
              </Link>
            </div>
          </div>
        </section>

        <PublicFooter />
      </HomepageInteractiveShell>
    </LanguageProvider>
  );
}
