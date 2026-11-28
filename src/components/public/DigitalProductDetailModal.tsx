// src/components/public/DigitalProductDetailModal.tsx
"use client";

import { useEffect, useState } from "react";
import { toDriveImageUrl as formatDriveUrl } from "@/lib/drive-url";
import { useLanguage } from "./LanguageProvider";
import DigitalCheckoutModal from "./DigitalCheckoutModal";
import {
  getDigitalCategoryIcon,
  getDigitalCategoryLabel,
  formatFileSize,
} from "@/lib/digital-product-types";

export default function DigitalProductDetailModal({
  product,
  allProducts = [],
  onClose,
}: {
  product: any;
  allProducts?: any[];
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const [showCheckout, setShowCheckout] = useState(false);

  // Body scroll lock & Escape key handler
  useEffect(() => {
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = original;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  if (!product) return null;

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl my-8 overflow-hidden"
        >
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-slate-200 px-5 py-3.5 flex items-center justify-between z-10">
            <div className="min-w-0 flex-1 pr-3">
              <h2 className="text-lg font-bold text-slate-900 truncate">
                {product.title}
              </h2>
              <p className="text-xs text-slate-500">
                {getDigitalCategoryIcon(product.category)}{" "}
                {getDigitalCategoryLabel(product.category)}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg text-xl flex-shrink-0 transition"
            >
              ✕
            </button>
          </div>

          {/* Selected Product Only */}
          <div className="p-5 sm:p-6 grid lg:grid-cols-2 gap-6">
            {/* Left: Selected Product Image */}
            <div>
              <div className="aspect-square bg-slate-100 rounded-xl overflow-hidden border border-slate-200/80 flex items-center justify-center">
                {product.thumbnailImage ? (
                  <img
                    src={formatDriveUrl(product.thumbnailImage)}
                    alt={product.title}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/placeholder.svg";
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-8xl">
                    {getDigitalCategoryIcon(product.category)}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Selected Product Details */}
            <div className="space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                {/* Price */}
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                  <p className="text-xs text-emerald-700 uppercase tracking-wide font-semibold">
                    {t("product.price")}
                  </p>
                  <p className="text-3xl sm:text-4xl font-bold text-emerald-700 mt-1">
                    {Number(product.price || 0).toLocaleString()}
                    <span className="text-base text-slate-500 ml-1">ETB</span>
                  </p>
                </div>

                {/* File info */}
                <div className="grid grid-cols-2 gap-2.5 text-sm">
                  <div className="p-3 bg-slate-50 border border-slate-200/70 rounded-lg">
                    <p className="text-xs text-slate-500">
                      {t("product.fileType")}
                    </p>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {product.fileType ? String(product.fileType).toUpperCase() : "—"}
                    </p>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200/70 rounded-lg">
                    <p className="text-xs text-slate-500">
                      {t("product.fileSize")}
                    </p>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {product.fileSize > 0 ? formatFileSize(product.fileSize) : "—"}
                    </p>
                  </div>
                </div>

                {/* Description */}
                {product.description && (
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 mb-1.5">
                      {t("product.description")}
                    </h3>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {product.description}
                    </p>
                  </div>
                )}
              </div>

              {/* Buy button */}
              <div className="pt-2 space-y-2">
                <button
                  type="button"
                  onClick={() => setShowCheckout(true)}
                  className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base sm:text-lg rounded-xl shadow-lg transition"
                >
                  💳 {t("digital.buy")}
                </button>

                <p className="text-xs text-slate-500 text-center">
                  🔒 Secure payment · 💬 WhatsApp support
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Checkout Modal */}
      {showCheckout && (
        <DigitalCheckoutModal
          product={product}
          onClose={() => setShowCheckout(false)}
        />
      )}
    </>
  );
}
