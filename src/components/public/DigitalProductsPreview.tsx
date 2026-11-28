// src/components/public/DigitalProductsPreview.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import DigitalProductCard from "./DigitalProductCard";
import {
  getDigitalCategoryLabel,
  getDigitalCategoryIcon,
} from "@/lib/digital-product-types";

export default function DigitalProductsPreview({ products }: { products: any[] }) {
  const categories = Array.from(
    new Set(products.map((p) => p.category).filter(Boolean))
  );
  const [selectedCat, setSelectedCat] = useState<string>("all");

  const filtered =
    selectedCat === "all"
      ? products
      : products.filter((p) => p.category === selectedCat);

  // Duplicate list for smooth infinite marquee animation when there are multiple items
  const animatedItems =
    filtered.length >= 2 ? [...filtered, ...filtered] : filtered;

  return (
    <section className="bg-gradient-to-b from-slate-50 to-white py-14 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <span className="inline-block px-3.5 py-1 rounded-full bg-sky-100 text-sky-700 text-xs font-bold mb-3">
            💎 Digital Products
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
            Templates, Designs &amp; E-Books
          </h2>
          <p className="mt-2 text-slate-600 max-w-2xl mx-auto">
            Instant download after payment — PSD banners, templates, and software.
          </p>

          {/* Category Filter Pills */}
          {categories.length > 1 && (
            <div className="flex flex-wrap justify-center gap-2 mt-5">
              <button
                type="button"
                onClick={() => setSelectedCat("all")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                  selectedCat === "all"
                    ? "bg-sky-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-sky-50"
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
                      ? "bg-sky-600 text-white shadow-sm"
                      : "bg-slate-100 text-slate-700 hover:bg-sky-50"
                  }`}
                >
                  {getDigitalCategoryIcon(cat)} {getDigitalCategoryLabel(cat)}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Animated Auto-Scrolling Track */}
      <div className="relative w-full overflow-hidden py-2 group">
        <style jsx>{`
          @keyframes marqueeDigital {
            0% {
              transform: translateX(0%);
            }
            100% {
              transform: translateX(-50%);
            }
          }
          .animate-digital-track {
            display: flex;
            width: max-content;
            animation: marqueeDigital 32s linear infinite;
          }
          .group:hover .animate-digital-track {
            animation-play-state: paused;
          }
        `}</style>

        <div
          className={
            filtered.length >= 2
              ? "animate-digital-track gap-5 px-4"
              : "max-w-7xl mx-auto px-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
          }
        >
          {animatedItems.map((p, idx) => (
            <div
              key={`${p.id}-${idx}`}
              className={filtered.length >= 2 ? "w-[290px] sm:w-[320px] shrink-0" : ""}
            >
              <DigitalProductCard product={p} />
            </div>
          ))}
        </div>
      </div>

      <div className="text-center mt-8 px-4">
        <Link
          href="/store/digital"
          className="inline-block px-6 py-3 bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-700 hover:to-blue-800 text-white font-semibold rounded-xl shadow-sm transition"
        >
          Browse All Digital Products →
        </Link>
      </div>
    </section>
  );
}
