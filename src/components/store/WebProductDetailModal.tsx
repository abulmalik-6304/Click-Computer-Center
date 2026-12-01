// src/components/store/WebProductDetailModal.tsx
"use client";

import { useEffect, useState } from "react";
import { toDriveImageUrl as formatDriveUrl } from "@/lib/drive-url";
import { useLanguage } from "@/components/public/LanguageProvider";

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

type Lang = "am" | "en";

const COPY = {
  en: {
    featured: "Featured",
    code: "Code",
    inStock: (stock: number, unit: string) => `In Stock (${stock} ${unit})`,
    outOfStock: "Out of Stock",
    productDetails: "Product Details",
    defaultDesc: (name: string) =>
      `${name} — available at Click Computer Center. Contact us on WhatsApp for full specifications and ordering.`,
    orderOnWa: "Order on WhatsApp",
    quickReplyTitle: "Quick WhatsApp Reply (For Incoming Order Messages)",
    quickReplySub: (orderText: string) =>
      `Ready-to-send product details when someone messages "${orderText}"`,
    copyReply: "Copy Reply",
    copied: "Copied",
    sendViaWa: "Send via WA",
    orderMsg: (name: string, price: string) =>
      `Hi! I want to order: ${name} (${price})`,
    replyPrice: "Price",
    replyCode: "Code",
    replyCategory: "Category",
    replyAvailability: "Availability",
    replyAvailIn: (stock: number, unit: string) => `In Stock (${stock} ${unit})`,
    replyAvailOut: "Out of Stock",
    replyDetails: "Details",
    storeName: "Click Computer Center",
  },
  am: {
    featured: "ተመራጭ",
    code: "ኮድ",
    inStock: (stock: number, unit: string) => `በክምችት አለ (${stock} ${unit})`,
    outOfStock: "ክምችት አልቋል",
    productDetails: "የምርት ዝርዝር መረጃ",
    defaultDesc: (name: string) =>
      `${name} — በክሊክ ኮምፒውተር ሴንተር ይገኛል። ለተጨማሪ ዝርዝር እና ለማዘዝ በዋትስአፕ ያነጋግሩን።`,
    orderOnWa: "በዋትስአፕ ይዘዙ",
    quickReplyTitle: "ፈጣን የዋትስአፕ ምላሽ (ለሚመጡ የትዕዛዝ መልዕክቶች)",
    quickReplySub: (orderText: string) =>
      `አንድ ሰው "${orderText}" ሲልህ ወዲያውኑ የምትልከው ዝርዝር መልዕክት`,
    copyReply: "ምላሽ ቅዳ",
    copied: "ተቀድቷል",
    sendViaWa: "በዋትስአፕ ላክ",
    orderMsg: (name: string, price: string) =>
      `Hi! I want to order: ${name} (${price})`,
    replyPrice: "ዋጋ",
    replyCode: "ኮድ",
    replyCategory: "ምድብ",
    replyAvailability: "ሁኔታ",
    replyAvailIn: (stock: number, unit: string) => `በክምችት አለ (${stock} ${unit})`,
    replyAvailOut: "ክምችት አልቋል",
    replyDetails: "ዝርዝር መረጃ",
    storeName: "ክሊክ ኮምፒውተር ሴንተር",
  },
};

export default function WebProductDetailModal({
  product,
  whatsappNumber,
  onClose,
}: {
  product: WebStoreProduct;
  whatsappNumber: string;
  onClose: () => void;
}) {
  const { lang: providerLang } = useLanguage() as { lang?: string };
  const initialLang: Lang =
    String(providerLang || "").toLowerCase().startsWith("en") ? "en" : "am";
  const [lang, setLang] = useState<Lang>(initialLang);
  const [copiedReply, setCopiedReply] = useState(false);

  useEffect(() => {
    if (providerLang) {
      setLang(
        String(providerLang).toLowerCase().startsWith("en") ? "en" : "am"
      );
    }
  }, [providerLang]);

  const t = COPY[lang];
  const unit = product.unitType || (lang === "am" ? "ፍሬ" : "pcs");
  const formattedPrice = `${Number(product.displayPrice || 0).toLocaleString()} ETB`;
  const cleanPhone = String(whatsappNumber || "").replace(/[^\d]/g, "");

  const orderText = t.orderMsg(product.displayName, formattedPrice);
  const whatsappOrderUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(orderText)}`
    : `https://wa.me/?text=${encodeURIComponent(orderText)}`;

  const detailedReplyText = [
    `📦 *${product.displayName}*`,
    `💰 ${t.replyPrice}: *${formattedPrice}*`,
    product.itemCode ? `🔖 ${t.replyCode}: ${product.itemCode}` : "",
    product.category ? `🗂 ${t.replyCategory}: ${product.category}` : "",
    typeof product.stock === "number"
      ? `📊 ${t.replyAvailability}: ${
          product.stock > 0
            ? t.replyAvailIn(product.stock, unit)
            : t.replyAvailOut
        }`
      : "",
    product.webDescription
      ? `\n📝 *${t.replyDetails}:*\n${product.webDescription}`
      : "",
    `\n📍 ${t.storeName}`,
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
        <div className="sticky top-0 bg-white border-b border-slate-200 px-5 py-3.5 flex items-center justify-between gap-2 z-10">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">
              {product.displayName}
            </h2>
            {product.featured && (
              <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-amber-100 text-amber-800 shrink-0">
                ⭐ {t.featured}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setLang("am")}
                className={`px-2.5 py-1 rounded-md transition ${
                  lang === "am"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                አማ
              </button>
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`px-2.5 py-1 rounded-md transition ${
                  lang === "en"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1 text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg"
            >
              ✕
            </button>
          </div>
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
                      {t.code}: {product.itemCode}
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
                        ? t.inStock(product.stock, unit)
                        : t.outOfStock}
                    </span>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-1">
                    {t.productDetails}
                  </p>
                  <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                    {product.webDescription || t.defaultDesc(product.displayName)}
                  </p>
                </div>
              </div>

              <a
                href={whatsappOrderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-center text-sm transition shadow-sm"
              >
                💬 {t.orderOnWa}
              </a>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  ⚡ {t.quickReplyTitle}
                </p>
                <p className="text-[11px] text-slate-500">
                  {t.quickReplySub(orderText)}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCopyReply}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 hover:bg-slate-800 text-white"
                >
                  {copiedReply ? `✅ ${t.copied}` : `📋 ${t.copyReply}`}
                </button>
                <a
                  href={whatsappQuickReplyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800"
                >
                  {t.sendViaWa}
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
