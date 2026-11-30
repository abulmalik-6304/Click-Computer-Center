// src/components/public/DigitalProductCard.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import DigitalCheckoutModal from "./DigitalCheckoutModal";
import {
  getDigitalCategoryLabel,
  getDigitalCategoryIcon,
  formatFileSize,
} from "@/lib/digital-product-types";
import { toDriveImageUrl as formatDriveUrl } from "@/lib/drive-url";

export default function DigitalProductCard({
  product,
  enableInlineCheckout = false,
}: {
  product: any;
  enableInlineCheckout?: boolean;
}) {
  const [showCheckout, setShowCheckout] = useState(false);

  const fileMetaParts = [
    product.fileSize > 0 ? formatFileSize(product.fileSize) : "",
    product.fileType ? String(product.fileType).toUpperCase() : "",
  ].filter(Boolean);

  const imageUrl = product.thumbnailImage
    ? formatDriveUrl(product.thumbnailImage)
    : "";

  const targetHref = `/store/digital?product=${encodeURIComponent(
    String(product.id || "")
  )}`;

  const cardContent = (
    <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden hover:shadow-xl hover:shadow-sky-900/10 hover:-translate-y-1 hover:border-sky-400 transition-all duration-300 flex flex-col group h-full">
      {/* Adaptive Thumbnail Container (Never crops Portrait or Landscape) */}
      <div className="relative h-56 sm:h-60 bg-gradient-to-br from-slate-100 via-sky-50/70 to-orange-50/50 overflow-hidden flex items-center justify-center p-2">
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
              className="relative z-10 max-h-full max-w-full w-auto h-auto object-contain rounded-lg shadow-sm group-hover:scale-[1.04] transition-transform duration-500"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-6xl animate-pulse">
            {getDigitalCategoryIcon(product.category)}
          </div>
        )}

        {product.featured && (
          <span className="absolute top-2.5 left-2.5 z-20 px-2.5 py-0.5 bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs rounded-full font-bold shadow-sm animate-pulse">
            ⭐ Featured
          </span>
        )}
        <span className="absolute top-2.5 right-2.5 z-20 px-2.5 py-0.5 bg-sky-600/95 text-white text-xs rounded-full font-semibold shadow-sm">
          ⚡ Digital
        </span>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <p className="text-xs text-sky-700 font-bold uppercase tracking-wide">
          {getDigitalCategoryIcon(product.category)}{" "}
          {getDigitalCategoryLabel(product.category)}
        </p>

        <h3 className="font-bold text-slate-900 mt-1 line-clamp-2 group-hover:text-sky-800 transition-colors">
          {product.title}
        </h3>

        {product.description && (
          <p className="text-sm text-slate-600 mt-2 line-clamp-2 flex-1 whitespace-pre-line">
            {product.description}
          </p>
        )}

        {fileMetaParts.length > 0 && (
          <p className="text-xs text-slate-500 mt-2 font-semibold">
            📎 {fileMetaParts.join(" · ")}
          </p>
        )}

        <div className="mt-3 pt-3 border-t border-slate-100">
          <div className="flex items-baseline justify-between">
            <p className="text-xl font-extrabold text-sky-700">
              {Number(product.price).toLocaleString()}{" "}
              <span className="text-xs font-bold text-slate-400">ETB</span>
            </p>
            <span className="text-[11px] font-semibold text-orange-600">
              Instant Access
            </span>
          </div>

          {enableInlineCheckout ? (
            <button
              type="button"
              onClick={() => setShowCheckout(true)}
              className="w-full mt-2.5 py-2.5 bg-gradient-to-r from-sky-600 to-blue-700 hover:from-orange-500 hover:to-orange-600 text-white font-bold rounded-xl transition-all duration-300 text-sm shadow-sm"
            >
              💳 Buy &amp; Download
            </button>
          ) : (
            <span className="block text-center w-full mt-2.5 py-2.5 bg-gradient-to-r from-sky-600 to-blue-700 group-hover:from-orange-500 group-hover:to-orange-600 text-white font-bold rounded-xl transition-all duration-300 text-sm shadow-sm">
              💳 Buy &amp; Download
            </span>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {enableInlineCheckout ? (
        cardContent
      ) : (
        <Link href={targetHref} className="block h-full">
          {cardContent}
        </Link>
      )}

      {enableInlineCheckout && showCheckout && (
        <DigitalCheckoutModal
          product={product}
          onClose={() => setShowCheckout(false)}
        />
      )}
    </>
  );
}
