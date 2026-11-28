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

  // Open product if ?product=ID is in URL
  useEffect(() => {
    if (typeof window === "undefined" || !products.length) return;
    const params = new URLSearchParams(window.location.search);
    const targetId = params.get("product");
    if (targetId) {
      const found = products.find((p) => String(p.id) === String(targetId));
      if (found) setSelected(found);
    }
  }, [products]);

  // Auto-rotate featured/highlighted digital items
  const promoPool =
    products.filter((p) => p.featured).length > 0
      ? products.filter((p) => p.featured)
      : products;

  useEffect(() => {
    if (promoPool.length <= 1 || promoPaused) return;
    const timer = setInterval(() => {
      setPromoIndex((prev) => (prev + 1) % promoPool.length);
    }, 5000);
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
      const tgUrl = `https://t.me/share/url?url=${encodeURIComponent(
        shareUrl
      )}&text=${encodeURIComponent(text)}`;
      window.open(tgUrl, "_blank", "noopener,noreferrer");
      return;
    }

    if (platform === "whatsapp") {
      const waUrl = `https://wa.me/?text=${encodeURIComponent(fullMessage)}`;
      window.open(waUrl, "_blank", "noopener,noreferrer");
      return;
    }

    if (platform === "facebook") {
      const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
        shareUrl
      )}&quote=${encodeURIComponent(text)}`;
      window.open(fbUrl, "_blank", "noopener,noreferrer");
      return;
    }

    // TikTok & Copy Link: copy caption + link so user can paste directly into TikTok or any app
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
    <>
      {/* Auto-Rotating Digital Item Spotlight / Promo Banner */}
      {activePromo && (
        <div
          onMouseEnter={() => setPromoPaused(true)}
          onMouseLeave={() => setPromoPaused(false)}
          className="bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 text-white rounded-2xl border border-sky-500/30 p-4 sm:p-5 shadow-lg mb-6"
        >
          <div className="flex flex-col md:flex-row items-center gap-4 sm:gap-6">
            <div
              onClick={() => setSelected(activePromo)}
              className="w-full md:w-44 h-28 rounded-xl overflow-hidden bg-slate-800 shrink-0 cursor-pointer border border-white/10"
            >
              {activePromo.thumbnailImage ? (
                <img
                  src={formatDriveUrl(activePromo.thumbnailImage)}
                  alt={activePromo.title}
                  className="w-full h-full object-cover"
                  onError={(e) =>
                    ((e.target as HTMLImageElement).src = "/placeholder.svg")
                  }
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-4xl">
                  {getDigitalCategoryIcon(activePromo.category)}
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 text-center md:text-left">
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-orange-500/20 border border-orange-400/40 text-orange-300 text-xs font-semibold mb-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-ping" />
                <span>Auto Spotlight · በራሱ የሚያስተዋውቅ</span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white truncate">
                {activePromo.title}
              </h2>
              {activePromo.description && (
                <p className="text-xs sm:text-sm text-slate-300 line-clamp-1 mt-0.5">
                  {activePromo.description}
                </p>
              )}
              <p className="text-base font-extrabold text-emerald-400 mt-1">
                {Number(activePromo.price).toLocaleString()} ETB
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSelected(activePromo)}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs sm:text-sm font-bold shadow transition"
              >
                👁 {t("digital.preview")}
              </button>

              {promoPool.length > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setPromoIndex(
                        (prev) => (prev - 1 + promoPool.length) % promoPool.length
                      )
                    }
                    className="px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold"
                    title="Previous item"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPromoIndex((prev) => (prev + 1) % promoPool.length)
                    }
                    className="px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold"
                    title="Next item"
                  >
                    ›
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Share bar for active spotlight item */}
          <div className="mt-3.5 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-sky-200 font-medium">
              📢 በሶሻል ሚዲያ አስተዋውቅ (Share):
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => handleShare(e, activePromo, "telegram")}
                className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 font-semibold transition"
              >
                ✈️ Telegram
              </button>
              <button
                type="button"
                onClick={(e) => handleShare(e, activePromo, "whatsapp")}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-200 font-semibold transition"
              >
                💬 WhatsApp
              </button>
              <button
                type="button"
                onClick={(e) => handleShare(e, activePromo, "facebook")}
                className="px-2.5 py-1 rounded-lg bg-blue-500/20 hover:bg-blue-500/35 text-blue-200 font-semibold transition"
              >
                📘 Facebook
              </button>
              <button
                type="button"
                onClick={(e) => handleShare(e, activePromo, "tiktok")}
                className="px-2.5 py-1 rounded-lg bg-pink-500/20 hover:bg-pink-500/35 text-pink-200 font-semibold transition"
              >
                {copiedId === `${activePromo.id}-tiktok`
                  ? "✅ Copied for TikTok!"
                  : "🎵 TikTok"}
              </button>
              <button
                type="button"
                onClick={(e) => handleShare(e, activePromo, "copy")}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition"
              >
                {copiedId === `${activePromo.id}-copy` ? "✅ Copied!" : "🔗 Copy Link"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Original Digital Products Grid + Detail Modal */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {products.map((product) => (
          <div
            key={product.id}
            onClick={() => setSelected(product)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") setSelected(product);
            }}
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-xl hover:border-emerald-300 transition group text-left flex flex-col cursor-pointer"
          >
            {/* Full image — ሙሉ ሆኖ */}
            <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
              {product.thumbnailImage ? (
                <img
                  src={formatDriveUrl(product.thumbnailImage)}
                  alt={product.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  onError={(e) =>
                    ((e.target as HTMLImageElement).src = "/placeholder.svg")
                  }
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-7xl bg-gradient-to-br from-emerald-50 to-slate-100">
                  {getDigitalCategoryIcon(product.category)}
                </div>
              )}
              {product.featured && (
                <span className="absolute top-2 left-2 px-2 py-1 bg-orange-500 text-white text-xs rounded-full font-semibold shadow">
                  {t("product.featured")}
                </span>
              )}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition flex items-center justify-center">
                <span className="opacity-0 group-hover:opacity-100 bg-white text-slate-900 px-3 py-1.5 rounded-lg text-xs font-semibold transition">
                  👁 {t("digital.preview")}
                </span>
              </div>
            </div>

            {/* Content */}
            <div className="p-4 flex-1 flex flex-col">
              <p className="text-xs text-slate-500 uppercase tracking-wide">
                {getDigitalCategoryIcon(product.category)}{" "}
                {getDigitalCategoryLabel(product.category)}
              </p>
              <h3 className="font-bold text-slate-900 mt-1 line-clamp-2">
                {product.title}
              </h3>
              {product.description && (
                <p className="text-sm text-slate-600 mt-2 line-clamp-2 flex-1">
                  {product.description}
                </p>
              )}

              {product.fileSize > 0 && (
                <p className="text-xs text-slate-400 mt-2">
                  📎 {formatFileSize(product.fileSize)}{" "}
                  {product.fileType?.toUpperCase()}
                </p>
              )}

              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <p className="text-xl font-bold text-emerald-600">
                  {Number(product.price).toLocaleString()}{" "}
                  <span className="text-sm text-slate-400">ETB</span>
                </p>

                {/* Quick Social Share Buttons */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => handleShare(e, product, "telegram")}
                    title="Share on Telegram"
                    className="px-2 py-1 rounded-md bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold transition"
                  >
                    ✈️
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleShare(e, product, "whatsapp")}
                    title="Share on WhatsApp"
                    className="px-2 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition"
                  >
                    💬
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleShare(e, product, "facebook")}
                    title="Share on Facebook"
                    className="px-2 py-1 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition"
                  >
                    📘
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleShare(e, product, "tiktok")}
                    title="Copy for TikTok & open upload"
                    className="px-2 py-1 rounded-md bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-semibold transition"
                  >
                    {copiedId === `${product.id}-tiktok` ? "✓" : "🎵"}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleShare(e, product, "copy")}
                    title="Copy Link"
                    className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
                  >
                    {copiedId === `${product.id}-copy` ? "✓" : "🔗"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Original Detail Modal */}
      {selected && (
        <DigitalProductDetailModal
          product={selected}
          allProducts={products}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
