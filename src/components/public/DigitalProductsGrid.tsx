// src/components/public/DigitalProductsGrid.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
  const router = useRouter();
  const { t } = useLanguage();
  const [selected, setSelected] = useState<any>(null);
  const [promoIndex, setPromoIndex] = useState(0);
  const [promoPaused, setPromoPaused] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function openProductWithAuth(product: any) {
    try {
      const res = await fetch("/api/client/me", { cache: "no-store" });
      const data = await res.json();
      if (!data?.authenticated) {
        const nextUrl = `/store/digital?product=${encodeURIComponent(
          String(product.id || "")
        )}`;
        router.push(`/client/login?next=${encodeURIComponent(nextUrl)}`);
        return;
      }
    } catch {
      const nextUrl = `/store/digital?product=${encodeURIComponent(
        String(product.id || "")
      )}`;
      router.push(`/client/login?next=${encodeURIComponent(nextUrl)}`);
      return;
    }

    setSelected(product);
  }

  useEffect(() => {
    if (typeof window === "undefined" || !products.length) return;
    const params = new URLSearchParams(window.location.search);
    const targetId = params.get("product");
    if (targetId) {
      const found = products.find((p) => String(p.id) === String(targetId));
      if (found) {
        openProductWithAuth(found);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  // Show up to 3 large spotlight items rotating together
  const visibleSpotlightItems = promoPool.slice(0, 3).map((_, idx) => {
    return promoPool[(promoIndex + idx) % promoPool.length];
  });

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
      window.open(
        "https://www.tiktok.com/upload",
        "_blank",
        "noopener,noreferrer"
      );
    }
  }

  return (
    <div className="space-y-10">
      <style jsx>{`
        @keyframes emojiFloat {
          0%,
          100% {
            transform: translateY(0px) rotate(0deg) scale(1);
          }
          50% {
            transform: translateY(-8px) rotate(8deg) scale(1.12);
          }
        }
        @keyframes emojiSpinSoft {
          0%,
          100% {
            transform: scale(1) rotate(-5deg);
          }
          50% {
            transform: scale(1.18) rotate(8deg);
          }
        }
        @keyframes spotlightCardIn {
          from {
            opacity: 0.55;
            transform: translateY(8px) scale(0.985);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .emoji-float {
          display: inline-block;
          animation: emojiFloat 3s ease-in-out infinite;
        }
        .emoji-pulse-rotate {
          display: inline-block;
          animation: emojiSpinSoft 2.6s ease-in-out infinite;
        }
        .spotlight-animate {
          animation: spotlightCardIn 0.45s ease-out;
        }
      `}</style>

      {/* Compact Digital Icons Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
        {products.map((product) => (
          <div
            key={product.id}
            onClick={() => openProductWithAuth(product)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ")
                openProductWithAuth(product);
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
                    {product.fileType
                      ? `· ${String(product.fileType).toUpperCase()}`
                      : ""}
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

      {/* Bottom Featured Spotlight Section — Large Icons + Animated Emojis + Copy Link Only */}
      {visibleSpotlightItems.length > 0 && (
        <section
          onMouseEnter={() => setPromoPaused(true)}
          onMouseLeave={() => setPromoPaused(false)}
          className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 text-white rounded-2xl border border-sky-500/30 p-5 sm:p-6 shadow-xl"
        >
          {/* Floating Emojis Background Accents */}
          <div className="pointer-events-none select-none flex items-center justify-between px-2 mb-4">
            <div className="flex items-center justify-between w-full flex-wrap gap-3">
              <h2 className="text-base sm:text-xl font-extrabold flex items-center gap-2">
                <span className="emoji-pulse-rotate text-2xl">✨</span>
                <span>Featured Spotlight · የተመረጡ ዲጂታል ፋይሎች</span>
                <span
                  className="emoji-float text-2xl"
                  style={{ animationDelay: "0.4s" }}
                >
                  💎
                </span>
                <span
                  className="emoji-float text-xl"
                  style={{ animationDelay: "0.9s" }}
                >
                  🚀
                </span>
              </h2>

              <div className="flex items-center gap-2">
                <span
                  className="emoji-float text-xl"
                  style={{ animationDelay: "0.2s" }}
                >
                  ⚡
                </span>
                <span
                  className="emoji-pulse-rotate text-xl"
                  style={{ animationDelay: "0.7s" }}
                >
                  🎨
                </span>
                {promoPool.length > 1 && (
                  <div className="flex items-center gap-1 ml-1">
                    <button
                      type="button"
                      onClick={() =>
                        setPromoIndex(
                          (prev) =>
                            (prev - 1 + promoPool.length) % promoPool.length
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition"
                      title="Previous"
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPromoIndex((prev) => (prev + 1) % promoPool.length)
                      }
                      className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition"
                      title="Next"
                    >
                      ›
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Large Spotlight Cards Grid */}
          <div
            key={promoIndex}
            className="spotlight-animate grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {visibleSpotlightItems.map((item, index) => (
              <div
                key={`${item.id}-${index}`}
                onClick={() => openProductWithAuth(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ")
                    openProductWithAuth(item);
                }}
                className="bg-white/95 text-slate-900 rounded-2xl border border-white/20 overflow-hidden hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 flex flex-col cursor-pointer group"
              >
                {/* Large Icon / Thumbnail Box */}
                <div className="relative h-52 sm:h-56 w-full bg-slate-100 overflow-hidden flex items-center justify-center p-3">
                  {item.thumbnailImage ? (
                    <img
                      src={formatDriveUrl(item.thumbnailImage)}
                      alt={item.title}
                      className="max-h-full max-w-full w-auto h-auto object-contain rounded-xl group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/placeholder.svg";
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-7xl">
                      <span
                        className="emoji-float"
                        style={{ animationDelay: `${index * 0.35}s` }}
                      >
                        {getDigitalCategoryIcon(item.category)}
                      </span>
                    </div>
                  )}

                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-orange-500 text-white text-xs font-bold shadow">
                    <span className="emoji-pulse-rotate mr-1">🔥</span>
                    {getDigitalCategoryLabel(item.category)}
                  </span>
                </div>

                {/* Large Spotlight Card Body */}
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 line-clamp-1">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 mt-1">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <p className="text-lg font-extrabold text-emerald-600">
                      {Number(item.price).toLocaleString()}{" "}
                      <span className="text-xs font-semibold text-slate-400">
                        ETB
                      </span>
                    </p>

                    {/* Copy Link Button Only */}
                    <button
                      type="button"
                      onClick={(e) => handleShare(e, item, "copy")}
                      className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-sky-700 text-white text-xs font-bold transition shadow-sm"
                    >
                      {copiedId === `${item.id}-copy` ? "✅ Copied!" : "🔗 Copy Link"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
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
