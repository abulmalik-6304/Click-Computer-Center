// src/components/store/WebProductDetailModal.tsx
"use client";

import { useState } from "react";
import { toDriveImageUrl as formatDriveUrl } from "@/lib/drive-url";

export interface WebStoreProduct {
  webProductId: string;
  itemId: string;
  displayName: string;
  displayPrice: number;
  showOnWeb: boolean;
  featured: boolean;
  webDescription: string;
  webImage: string;
  displayOrder: number;
  addedAt: string;
  category?: string;
  itemCode?: string;
  stock?: number;
  unitType?: string;
}

export default function WebProductDetailModal({
  product,
  whatsappNumber,
  onClose,
}: {
  product: WebStoreProduct;
  whatsappNumber: string;
  onClose: () => void;
}) {
  const [copiedReply, setCopiedReply] = useState(false);

  const formattedPrice = `${Number(product.displayPrice || 0).toLocaleString()} ETB`;
  const cleanPhone = whatsappNumber.replace(/[^\d]/g, "");

  const orderText = `Hi! I want to order: ${product.displayName} (${formattedPrice})`;
  const whatsappOrderUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(orderText)}`
    : `https://wa.me/?text=${encodeURIComponent(orderText)}`;

  // ዋትስአፕ ላይ "Hi! I want to order: ..." ሲደርስህ ገዢው/አዘዙ ለሚል ሰው የምትልከው ዝርዝር ምላሽ
  const detailedReplyText = [
    `📦 *${product.displayName}*`,
    `💰 Price: *${formattedPrice}*`,
    product.itemCode ? `🔖 Code: ${product.itemCode}` : "",
    product.category ? `🗂 Category: ${product.category}` : "",
    typeof product.stock === "number"
      ? `📊 Availability: ${
          product.stock > 0
            ? `In Stock (${product.stock} ${product.unitType || "pcs"})`
            : "Out of Stock"
        }`
      : "",
    product.webDescription ? `\n📝 *Details:*\n${product.webDescription}` : "",
    `\n📍 Click Computer Center`,
  ]
    .filter(Boolean)
    .join("\n");

  const whatsappQuickReplyUrl = `https://wa.me/?text=${encodeURIComponent(
    detailedReplyText
  )}`;

  async function handleCopyReply() {
    try {
      await navigator.clipboard.writeText(detailedReplyText);
      setCopiedReply(true);
      setTimeout(() => setCopiedReply(false), 2000);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = detailedReplyText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopiedReply(true);
      setTimeout(() => setCopiedReply(false), 2000);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-slate-200 px-5 py-3.5 flex items-center justify-between z-10">
          <div className="flex items-center gap-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {product.displayName}
            </h2>
            {product.featured && (
              <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-amber-100 text-amber-800">
                ⭐ Featured
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg"
          >
            ✕
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="aspect-square rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
              <img
                src={formatDriveUrl(product.webImage)}
                alt={product.displayName}
                className="w-full h-full object-cover"
                onError={(e) =>
                  ((e.target as HTMLImageElement).src = "/placeholder.svg")
                }
              />
            </div>

            <div className="flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <p className="text-2xl font-bold text-emerald-600">
                  {formattedPrice}
                </p>

                <div className="flex flex-wrap gap-2 text-xs">
                  {product.category && (
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
                      {product.category}
                    </span>
                  )}
                  {product.itemCode && (
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
                      Code: {product.itemCode}
                    </span>
                  )}
                  {typeof product.stock === "number" && (
                    <span
                      className={`px-2.5 py-1 rounded-full font-semibold ${
                        product.stock > 0
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-rose-100 text-rose-700"
                      }`}
                    >
                      {product.stock > 0
                        ? `In Stock (${product.stock})`
                        : "Out of Stock"}
                    </span>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-1">
                    Product Details
                  </p>
                  <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                    {product.webDescription ||
                      `${product.displayName} — available at Click Computer Center. Contact us on WhatsApp for full specifications and ordering.`}
                  </p>
                </div>
              </div>

              <a
                href={whatsappOrderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-center text-sm transition shadow-sm"
              >
                💬 Order on WhatsApp
              </a>
            </div>
          </div>

          {/* ፈጣን የዋትስአፕ ምላሽ መላኪያ / Quick Reply Helper */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  ⚡ Quick WhatsApp Reply (For Incoming Order Messages)
                </p>
                <p className="text-[11px] text-slate-500">
                  Ready-to-send product details when someone messages &ldquo;
                  {orderText}&rdquo;
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCopyReply}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 hover:bg-slate-800 text-white"
                >
                  {copiedReply ? "✅ Copied" : "📋 Copy Reply"}
                </button>
                <a
                  href={whatsappQuickReplyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800"
                >
                  Send via WA
                </a>
              </div>
            </div>

            <pre className="text-xs text-slate-700 bg-white border border-slate-200 rounded-lg p-3 whitespace-pre-wrap font-sans">
              {detailedReplyText}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
