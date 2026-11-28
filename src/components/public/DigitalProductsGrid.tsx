// src/components/public/DigitalProductsGrid.tsx
"use client";

import { useEffect, useState } from "react";
import { toDriveImageUrl as formatDriveUrl } from "@/lib/drive-url";
import { useLanguage } from "./LanguageProvider";
import DigitalProductDetailModal from "./DigitalProductDetailModal";
import {
  getDigitalCategoryIcon,
  getDigitalCategoryLabel,
  formatFileSize,
} from "@/lib/digital-product-types";

function getProductShareUrl(product: any) {
  if (typeof window === "undefined") return "";
  const url = new URL(`${window.location.origin}/store/digital`);
  if (product?.id) url.searchParams.set("product", String(product.id));
  return url.toString();
}

function getShareText(product: any) {
  const priceText = `${Number(product.price || 0).toLocaleString()} ETB`;
  return `💎 ${product.title} — ${priceText}\nClick Computer Center Digital Store`;
}

export default function DigitalProductsGrid({ products }: { products: any[] }) {
  const { t } = useLanguage();
  const [selected, setSelected] = useState<any>(null);
  const [promoIndex, setPromoIndex] = useState(0);
  const [promoPaused, setPromoPaused] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !products.length) return;
    const params = new URLSearchParams(window.location.search);
    const targetId = params.get("product");
    if (targetId) {
      const found = products.find((p) => String(p.id) === String(targetId));
      if (found) setSelected(found);
    }
  }, [products]);

  const promoPool =
    products.filter((p) => p.featured).length > 0
      ? products.filter((p) => p.featured)
      : products;

  useEffect(() => {
    if (promoPool.length <= 1 || promoPaused) return;
    const timer = setInterval(() => {
      setPromoIndex((prev) => (prev + 1) % promoPool.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [promoPool.length, promoPaused]);

  const activePromo =
    promoPool.length > 0 ? promoPool[promoIndex % promoPool.length] : null;

  async function handleShare(
    e: React.MouseEvent,
    product: any,
    platform: "telegram" | "whatsapp" | "facebook" | "tiktok" | "copy"
  ) {
    e.preventDefault();
    e.stopPropagation();

    const shareUrl = getProductShareUrl(product);
    const text = getShareText(product);
    const fullMessage = `${text}\n${shareUrl}`;

    if (platform === "telegram") {
      window.open(
        `https://t.me/share/url?url=${encodeURIComponent(
          shareUrl
        )}&text=${encodeURIComponent(text)}`,
        "_blank",
        "noopener,noreferrer"
      );
      return;
    }

    if (platform === "whatsapp") {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(fullMessage)}`,
        "_blank",
        "noopener,noreferrer"
      );
      return;
    }

    if (platform === "facebook") {
      window.open(
        `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
          shareUrl
        )}&quote=${encodeURIComponent(text)}`,
        "_blank",
        "noopener,noreferrer"
      );
      return;
    }

    try {
      await navigator.clipboard.writeText(fullMessage);
    } catch {
      const input = document.createElement("textarea");
      input.value = fullMessage;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
    }

    setCopiedId(`${product.id}-${platform}`);
    setTimeout(() => setCopiedId(null), 2500);

    if (platform === "tiktok") {
      window.open("https://www.tiktok.com/upload", "_blank", "noopener,noreferrer");
    }
  }

  return (
    <div className="space-y-8">
      {/* Compact Digital Icons Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
        {products.map((product) => (
          <div
            key={product.id}
            onClick={() => setSelected(product)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") setSelected(product);
            }}
            className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-md hover:border-sky-400 transition group text-left flex flex-col cursor-pointer"
          >
            {/* Resized Thumbnail Container */}
            <div className="relative h-32 sm:h-36 w-full bg-slate-100 overflow-hidden flex items-center justify-center p-1.5">
              {product.thumbnailImage ? (
                <img
                  src={formatDriveUrl(product.thumbnailImage)}
                  alt={product.title}
                  className="max-h-full max-w-full w-auto h-auto object-contain rounded-md group-hover:scale-105 transition duration-300"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/placeholder.svg";
                  }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-4xl">
                  {getDigitalCategoryIcon(product.category)}
                </div>
              )}

              {product.featured && (
                <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 bg-orange-500 text-white text-[10px] rounded-full font-semibold">
                  {t("product.featured")}
                </span>
              )}
            </div>

            {/* Compact Card Content */}
            <div className="p-2.5 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-[10px] text-slate-400 uppercase tracking-wide truncate">
                  {getDigitalCategoryIcon(product.category)}{" "}
                  {getDigitalCategoryLabel(product.category)}
                </p>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5 line-clamp-1">
                  {product.title}
                </h3>
                {product.fileSize > 0 && (
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {formatFileSize(product.fileSize)}{" "}
                    {product.fileType ? `· ${String(product.fileType).toUpperCase()}` : ""}
                  </p>
                )}
              </div>

              <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
                <p className="text-sm font-extrabold text-emerald-600">
                  {Number(product.price).toLocaleString()}{" "}
                  <span className="text-[10px] font-normal text-slate-400">
                    ETB
                  </span>
                </p>

                {/* Share Icons */}
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={(e) => handleShare(e, product, "telegram")}
                    title="Telegram"
                    className="p-1 rounded hover:bg-sky-50 text-sky-700 text-xs transition"
                  >
                    ✈️
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleShare(e, product, "whatsapp")}
                    title="WhatsApp"
                    className="p-1 rounded hover:bg-emerald-50 text-emerald-700 text-xs transition"
                  >
                    💬
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleShare(e, product, "facebook")}
                    title="Facebook"
                    className="p-1 rounded hover:bg-blue-50 text-blue-700 text-xs transition"
                  >
                    📘
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleShare(e, product, "tiktok")}
                    title="TikTok"
                    className="p-1 rounded hover:bg-pink-50 text-pink-700 text-xs transition"
                  >
                    {copiedId === `${product.id}-tiktok` ? "✓" : "🎵"}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleShare(e, product, "copy")}
                    title="Copy Link"
                    className="p-1 rounded hover:bg-slate-100 text-slate-600 text-xs transition"
                  >
                    {copiedId === `${product.id}-copy` ? "✓" : "🔗"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Promo / Showcase Section (Clean title, placed below products) */}
      {activePromo && (
        <section
          onMouseEnter={() => setPromoPaused(true)}
          onMouseLeave={() => setPromoPaused(false)}
          className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
            <h2 className="text-sm sm:text-base font-bold text-slate-800">
              ✨ Featured Spotlight · የተመረጡ ዲጂታል ፋይሎች
            </h2>
            {promoPool.length > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setPromoIndex(
                      (prev) => (prev - 1 + promoPool.length) % promoPool.length
                    )
                  }
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                  title="Previous"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPromoIndex((prev) => (prev + 1) % promoPool.length)
                  }
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                  title="Next"
                >
                  ›
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div
              onClick={() => setSelected(activePromo)}
              className="w-full sm:w-36 h-24 rounded-xl bg-slate-100 border border-slate-200/80 flex items-center justify-center p-1.5 shrink-0 cursor-pointer overflow-hidden"
            >
              {activePromo.thumbnailImage ? (
                <img
                  src={formatDriveUrl(activePromo.thumbnailImage)}
                  alt={activePromo.title}
                  className="max-h-full max-w-full w-auto h-auto object-contain rounded"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/placeholder.svg";
                  }}
                />
              ) : (
                <span className="text-3xl">
                  {getDigitalCategoryIcon(activePromo.category)}
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0 text-center sm:text-left">
              <p className="text-[11px] font-semibold text-sky-700 uppercase">
                {getDigitalCategoryIcon(activePromo.category)}{" "}
                {getDigitalCategoryLabel(activePromo.category)}
              </p>
              <h3 className="text-base font-bold text-slate-900 truncate mt-0.5">
                {activePromo.title}
              </h3>
              {activePromo.description && (
                <p className="text-xs text-slate-600 line-clamp-1 mt-0.5">
                  {activePromo.description}
                </p>
              )}
              <p className="text-sm font-extrabold text-emerald-600 mt-1">
                {Number(activePromo.price).toLocaleString()} ETB
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setSelected(activePromo)}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
              >
                👁 {t("digital.preview")}
              </button>
              <button
                type="button"
                onClick={(e) => handleShare(e, activePromo, "telegram")}
                className="px-2.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold transition"
              >
                ✈️ Telegram
              </button>
              <button
                type="button"
                onClick={(e) => handleShare(e, activePromo, "whatsapp")}
                className="px-2.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition"
              >
                💬 WhatsApp
              </button>
              <button
                type="button"
                onClick={(e) => handleShare(e, activePromo, "facebook")}
                className="px-2.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition"
              >
                📘 Facebook
              </button>
              <button
                type="button"
                onClick={(e) => handleShare(e, activePromo, "tiktok")}
                className="px-2.5 py-2 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-semibold transition"
              >
                {copiedId === `${activePromo.id}-tiktok` ? "✅ Copied" : "🎵 TikTok"}
              </button>
              <button
                type="button"
                onClick={(e) => handleShare(e, activePromo, "copy")}
                className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
              >
                {copiedId === `${activePromo.id}-copy` ? "✅ Copied" : "🔗 Copy"}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Selected Product Detail Modal Only */}
      {selected && (
        <DigitalProductDetailModal
          product={selected}
          allProducts={products}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
