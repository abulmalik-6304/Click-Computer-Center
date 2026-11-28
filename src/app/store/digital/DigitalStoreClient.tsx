// src/app/store/digital/DigitalStoreClient.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useLanguage } from "@/components/public/LanguageProvider";
import DigitalProductsGrid from "@/components/public/DigitalProductsGrid";
import {
  getDigitalCategoryLabel,
  getDigitalCategoryIcon,
} from "@/lib/digital-product-types";

export default function DigitalStoreClient({
  initialProducts,
  categories,
}: {
  initialProducts: any[];
  categories: string[];
}) {
  const { t } = useLanguage();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">(
    "featured"
  );
  const [activeProduct, setActiveProduct] = useState<any>(null);

  useEffect(() => {
    function handleOpen(e: any) {
      setActiveProduct(e.detail);
    }
    window.addEventListener("openDigitalProduct", handleOpen);
    return () => window.removeEventListener("openDigitalProduct", handleOpen);
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const list = initialProducts.filter((p) => {
      const matchQ =
        !q ||
        String(p.title || "")
          .toLowerCase()
          .includes(q) ||
        String(p.description || "")
          .toLowerCase()
          .includes(q) ||
        String(p.fileType || "")
          .toLowerCase()
          .includes(q);
      const matchCat =
        categoryFilter === "all" || p.category === categoryFilter;
      return matchQ && matchCat;
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }
    return [...list].sort((a, b) => {
      if (Boolean(a.featured) !== Boolean(b.featured)) {
        return a.featured ? -1 : 1;
      }
      return String(a.title || "").localeCompare(String(b.title || ""));
    });
  }, [initialProducts, search, categoryFilter, sortBy]);

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 via-sky-50/30 to-slate-100">
      <style jsx>{`
        @keyframes floatSlow {
          0%,
          100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-6px);
          }
        }
        @keyframes fadeUpCard {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-float-slow {
          animation: floatSlow 3.6s ease-in-out infinite;
        }
        .animate-fade-up {
          animation: fadeUpCard 0.45s ease-out both;
        }
      `}</style>

      {/* Modern Digital Shop Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-sky-950 to-blue-950 text-white py-14 sm:py-16">
        {/* Decorative animated orbs */}
        <div className="pointer-events-none absolute -top-20 -left-20 w-72 h-72 rounded-full bg-sky-500/20 blur-3xl animate-pulse" />
        <div className="pointer-events-none absolute -bottom-24 -right-20 w-80 h-80 rounded-full bg-orange-500/20 blur-3xl animate-pulse" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-sm text-xs font-semibold text-sky-200 mb-4 animate-float-slow">
            <span className="w-2 h-2 rounded-full bg-orange-400 animate-ping" />
            <span>⚡ Digital Assets · Instant Delivery</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-3">
            <span className="bg-gradient-to-r from-white via-sky-200 to-orange-300 bg-clip-text text-transparent">
              {t("digital.title")}
            </span>
          </h1>

          <p className="text-base sm:text-lg text-sky-100/80 max-w-2xl mx-auto">
            {t("digital.subtitle")}
          </p>

          {/* Shop Highlights Strip */}
          <div className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-3xl mx-auto text-left">
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <span className="text-xl animate-bounce">🚀</span>
              <div>
                <p className="text-xs font-bold text-white">Fast Delivery</p>
                <p className="text-[11px] text-sky-200/75">
                  Telegram bot &amp; direct download link
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <span className="text-xl">🎨</span>
              <div>
                <p className="text-xs font-bold text-white">Ready Templates</p>
                <p className="text-[11px] text-sky-200/75">
                  PSD banners, graphics &amp; digital files
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <span className="text-xl">🛡️</span>
              <div>
                <p className="text-xs font-bold text-white">Verified Order</p>
                <p className="text-[11px] text-sky-200/75">
                  Simple receipt check &amp; support
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Shop Body */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Search, Sort & Category Filter Bar */}
        <div className="bg-white/95 backdrop-blur p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                🔍
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("common.search")}
                className="w-full rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 outline-none pl-10 pr-4 py-2.5 text-sm transition"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label="Sort products"
              className="rounded-xl border border-slate-300 focus:border-sky-500 outline-none px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-white"
            >
              <option value="featured">⭐ Featured First</option>
              <option value="price-asc">💰 Price: Low to High</option>
              <option value="price-desc">💎 Price: High to Low</option>
            </select>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCategoryFilter("all")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                  categoryFilter === "all"
                    ? "bg-gradient-to-r from-sky-600 to-blue-700 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-sky-50 hover:text-sky-700"
                }`}
              >
                {t("common.all")} ({initialProducts.length})
              </button>
              {categories.map((cat) => (
                <button
                  type="button"
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                    categoryFilter === cat
                      ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-sm"
                      : "bg-slate-100 text-slate-700 hover:bg-orange-50 hover:text-orange-700"
                  }`}
                >
                  {getDigitalCategoryIcon(cat)} {getDigitalCategoryLabel(cat)}
                </button>
              ))}
            </div>

            <p className="text-xs font-semibold text-slate-500">
              Showing <span className="text-sky-700 font-bold">{filtered.length}</span>{" "}
              digital {filtered.length === 1 ? "item" : "items"}
            </p>
          </div>
        </div>

        {/* Products Grid */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
            <p className="text-5xl mb-3 animate-float-slow">💎</p>
            <p className="text-slate-600 font-medium">{t("common.noResults")}</p>
            {(search || categoryFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategoryFilter("all");
                }}
                className="mt-4 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="animate-fade-up">
            <DigitalProductsGrid products={filtered} />
          </div>
        )}
      </div>
    </main>
  );
}
