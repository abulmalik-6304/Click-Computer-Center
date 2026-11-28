// src/components/public/DigitalProductCard.tsx
"use client";

import { useState } from "react";
import DigitalCheckoutModal from "./DigitalCheckoutModal";
import {
  getDigitalCategoryLabel,
  getDigitalCategoryIcon,
  formatFileSize,
} from "@/lib/digital-product-types";
import { toDriveImageUrl as formatDriveUrl } from "@/lib/drive-url";

export default function DigitalProductCard({ product }: { product: any }) {
  const [showCheckout, setShowCheckout] = useState(false);

  const fileMetaParts = [
    product.fileSize > 0 ? formatFileSize(product.fileSize) : "",
    product.fileType ? String(product.fileType).toUpperCase() : "",
  ].filter(Boolean);

  const imageUrl = product.thumbnailImage
    ? formatDriveUrl(product.thumbnailImage)
    : "";

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-xl hover:border-sky-400 transition flex flex-col group">
        {/* Adaptive Thumbnail Container (Never crops Portrait or Landscape) */}
        <div className="relative h-56 sm:h-60 bg-gradient-to-br from-slate-100 via-sky-50/60 to-orange-50/40 overflow-hidden flex items-center justify-center p-2">
          {imageUrl ? (
            <>
              {/* Subtle blurred backdrop so portrait & landscape both look framed */}
              <img
                src={imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-xl opacity-20 scale-110 pointer-events-none"
              />
              <img
                src={imageUrl}
                alt={product.title}
                className="relative z-10 max-h-full max-w-full w-auto h-auto object-contain rounded-lg shadow-sm group-hover:scale-[1.03] transition duration-500"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-6xl">
              {getDigitalCategoryIcon(product.category)}
            </div>
          )}

          {product.featured && (
            <span className="absolute top-2.5 left-2.5 z-20 px-2.5 py-0.5 bg-orange-500 text-white text-xs rounded-full font-semibold shadow-sm">
              ⭐ Featured
            </span>
          )}
          <span className="absolute top-2.5 right-2.5 z-20 px-2.5 py-0.5 bg-sky-600 text-white text-xs rounded-full font-semibold shadow-sm">
            💎 Digital
          </span>
        </div>

        <div className="p-4 flex-1 flex flex-col">
          <p className="text-xs text-sky-700 font-semibold uppercase tracking-wide">
            {getDigitalCategoryIcon(product.category)}{" "}
            {getDigitalCategoryLabel(product.category)}
          </p>

          <h3 className="font-bold text-slate-900 mt-1 line-clamp-2">
            {product.title}
          </h3>

          {product.description && (
            <p className="text-sm text-slate-600 mt-2 line-clamp-2 flex-1 whitespace-pre-line">
              {product.description}
            </p>
          )}

          {fileMetaParts.length > 0 && (
            <p className="text-xs text-slate-500 mt-2 font-medium">
              📎 {fileMetaParts.join(" · ")}
            </p>
          )}

          <div className="mt-3 pt-3 border-t border-slate-100">
            <p className="text-xl font-extrabold text-sky-700">
              {Number(product.price).toLocaleString()}{" "}
              <span className="text-sm font-medium text-slate-400">ETB</span>
            </p>
            <button
              type="button"
              onClick={() => setShowCheckout(true)}
              className="w-full mt-2 py-2.5 bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-700 hover:to-blue-800 text-white font-semibold rounded-xl transition text-sm shadow-sm"
            >
              💳 Buy & Download
            </button>
          </div>
        </div>
      </div>

      {showCheckout && (
        <DigitalCheckoutModal
          product={product}
          onClose={() => setShowCheckout(false)}
        />
      )}
    </>
  );
}
