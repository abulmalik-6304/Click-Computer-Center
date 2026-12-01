// src/app/store/digital/DigitalStoreClient.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useLanguage } from "@/components/public/LanguageProvider";
import DigitalProductsGrid from "@/components/public/DigitalProductsGrid";

export default function DigitalStoreClient({
  initialProducts,
  categories,
  promoGifUrl,
}: {
  initialProducts: any[];
  categories: string[];
  promoGifUrl?: string;
}) {
  const { t } = useLanguage();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [, setActiveProduct] = useState<any>(null);
  const [gifFailed, setGifFailed] = useState(false);

  const activePromoGif =
    promoGifUrl ||
    process.env.NEXT_PUBLIC_DIGITAL_PROMO_GIF ||
    "/digital-promo.gif";

  useEffect(() => {
    function handleOpen(e: any) {
      setActiveProduct(e.detail);
    }
    window.addEventListener("openDigitalProduct", handleOpen);
    return () => window.removeEventListener("openDigitalProduct", handleOpen);
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return initialProducts.filter((p) => {
      const matchQ =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      const matchCat =
        categoryFilter === "all" || p.category === categoryFilter;
      return matchQ && matchCat;
    });
  }, [initialProducts, search, categoryFilter]);

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Header with Left Title & Right Promo GIF Slot */}
      <div className="bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 text-white py-10 sm:py-12 border-b border-emerald-500/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
            {/* Left Side: Title & Subtitle */}
            <div className="text-center lg:text-left lg:flex-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold mb-3">
                ⚡ Instant Digital Delivery
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-2">
                {t("digital.title")}
              </h1>
              <p className="text-base sm:text-lg text-slate-300 max-w-xl mx-auto lg:mx-0">
                {t("digital.subtitle")}
              </p>
            </div>

            {/* Right Side: Promo GIF Display Slot */}
            <div className="w-full max-w-md lg:w-[420px] shrink-0">
              {!gifFailed ? (
                <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-slate-950/60 shadow-2xl">
                  <img
                    src={activePromoGif}
                    alt="Digital Store Promotion"
                    className="w-full h-36 sm:h-44 object-cover"
                    onError={() => setGifFailed(true)}
                  />
                  <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-sm text-[10px] font-bold text-amber-300 border border-white/10">
                    ✨ PROMO
                  </span>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-emerald-400/35 bg-white/5 backdrop-blur-sm p-5 text-center">
                  <div className="text-3xl mb-1.5 animate-bounce">🎬</div>
                  <p className="text-xs font-bold text-emerald-300">
                    Promo GIF Banner Space
                  </p>
                  <p className="text-[11px] text-slate-300 mt-1">
                    የማስታወቂያ GIF ፋይልዎን{" "}
                    <code className="px-1.5 py-0.5 rounded bg-black/40 text-amber-300">
                      public/digital-promo.gif
                    </code>{" "}
                    ላይ ሲያስቀምጡ እዚህ ይታያል።
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Filters */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("common.search")}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategoryFilter("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                categoryFilter === "all"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {t("common.all")} ({initialProducts.length})
            </button>
            {categories.map((cat) => (
              <button
                type="button"
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                  categoryFilter === cat
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Products */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <p className="text-4xl mb-3">💎</p>
            <p className="text-slate-500">{t("common.noResults")}</p>
          </div>
        ) : (
          <DigitalProductsGrid products={filtered} />
        )}
      </div>
    </main>
  );
}
