// src/components/public/PhysicalProductsPreview.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import ProductCard from "./ProductCard";
import { BUSINESS_INFO } from "@/lib/public-constants";

export default function PhysicalProductsPreview({ products }: { products: any[] }) {
  const categories = Array.from(
    new Set(products.map((p) => p.category).filter(Boolean))
  );
  const [selectedCat, setSelectedCat] = useState<string>("all");

  const filtered =
    selectedCat === "all"
      ? products
      : products.filter((p) => p.category === selectedCat);

  const animatedItems =
    filtered.length >= 2 ? [...filtered, ...filtered] : filtered;

  return (
    <section className="bg-slate-50 py-14 border-t border-slate-200/70 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <span className="inline-block px-3.5 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-bold mb-3">
            🛒 Physical Store
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
            Computers &amp; Accessories
          </h2>
          <p className="mt-2 text-slate-600 max-w-2xl mx-auto">
            Visit us or order online — pick up in {BUSINESS_INFO.city}.
          </p>

          {/* Category Filter Pills */}
          {categories.length > 1 && (
            <div className="flex flex-wrap justify-center gap-2 mt-5">
              <button
                type="button"
                onClick={() => setSelectedCat("all")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                  selectedCat === "all"
                    ? "bg-orange-500 text-white shadow-sm"
                    : "bg-white text-slate-700 border border-slate-200 hover:border-orange-300"
                }`}
              >
                All ({products.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCat(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    selectedCat === cat
                      ? "bg-orange-500 text-white shadow-sm"
                      : "bg-white text-slate-700 border border-slate-200 hover:border-orange-300"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Animated Auto-Scrolling Track (Reverse direction for visual contrast) */}
      <div className="relative w-full overflow-hidden py-2 group">
        <style jsx>{`
          @keyframes marqueePhysical {
            0% {
              transform: translateX(-50%);
            }
            100% {
              transform: translateX(0%);
            }
          }
          .animate-physical-track {
            display: flex;
            width: max-content;
            animation: marqueePhysical 35s linear infinite;
          }
          .group:hover .animate-physical-track {
            animation-play-state: paused;
          }
        `}</style>

        <div
          className={
            filtered.length >= 2
              ? "animate-physical-track gap-5 px-4"
              : "max-w-7xl mx-auto px-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5"
          }
        >
          {animatedItems.map((p, idx) => (
            <div
              key={`${p.id}-${idx}`}
              className={filtered.length >= 2 ? "w-[240px] sm:w-[270px] shrink-0" : ""}
            >
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      </div>

      <div className="text-center mt-8 px-4">
        <Link
          href="/store"
          className="inline-block px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-semibold rounded-xl shadow-sm transition"
        >
          Browse Full Store →
        </Link>
      </div>
    </section>
  );
}
