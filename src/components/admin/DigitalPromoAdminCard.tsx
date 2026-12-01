// src/components/admin/DigitalPromoAdminCard.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { toDriveImageUrl } from "@/lib/drive-url";

export default function DigitalPromoAdminCard() {
  const [imageUrl, setImageUrl] = useState("/digital-promo.gif");
  const [title, setTitle] = useState("Digital Store Promo");
  const [linkUrl, setLinkUrl] = useState("/store/digital");
  const [active, setActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/digital-promo", {
          cache: "no-store",
        });
        const data = await res.json();
        if (mounted && data?.promo) {
          setImageUrl(data.promo.imageUrl || "/digital-promo.gif");
          setTitle(data.promo.title || "Digital Store Promo");
          setLinkUrl(data.promo.linkUrl || "/store/digital");
          setActive(Boolean(data.promo.active));
        }
      } catch {
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setMessage(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "promos");

      const res = await fetch("/api/admin/digital-promo/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok || !data?.url) {
        setMessage({
          type: "err",
          text: data?.error || "GIF ፋይሉን መጫን አልተቻለም።",
        });
      } else {
        setImageUrl(data.url);
        setMessage({
          type: "ok",
          text: "GIF ፋይሉ ተጭኗል! ለማጽናት 'Save Digital Promo' የሚለውን ይጫኑ።",
        });
      }
    } catch {
      setMessage({
        type: "err",
        text: "ፋይሉን በመጫን ላይ ስህተት አጋጥሟል።",
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/digital-promo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl: imageUrl.trim(),
          title: title.trim(),
          linkUrl: linkUrl.trim(),
          active,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({
          type: "err",
          text: data?.error || "ማስቀመጥ አልተቻለም።",
        });
      } else {
        setMessage({
          type: "ok",
          text: "የዲጂታል ገጽ ማስታወቂያ በተሳካ ሁኔታ ተቀምጧል / ታድሷል!",
        });
      }
    } catch {
      setMessage({
        type: "err",
        text: "የኔትወርክ ስህተት አጋጥሟል። እንደገና ይሞክሩ።",
      });
    } finally {
      setSaving(false);
    }
  }

  const previewSrc = imageUrl.trim() ? toDriveImageUrl(imageUrl.trim()) : "";

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <span>🎬</span>
            <span>Digital Store Header Promo GIF · የዲጂታል ገጽ ማስታወቂያ</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            በ /store/digital ገጽ ላይ ከርዕሱ በቀኝ በኩል የሚታየውን የማስታወቂያ GIF እዚህ መቀየር ወይም ማጥፋት ትችላለህ።
          </p>
        </div>

        <label className="inline-flex items-center gap-2 cursor-pointer select-none px-3 py-1.5 rounded-lg bg-slate-100">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="w-4 h-4 rounded accent-emerald-600"
          />
          <span className="text-xs font-bold text-slate-700">
            {active ? "Active (በገጹ ላይ ይታያል)" : "Hidden (ተደብቋል)"}
          </span>
        </label>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500 py-3">በመጫን ላይ...</p>
      ) : (
        <form onSubmit={handleSave} className="grid lg:grid-cols-2 gap-6">
          <div className="space-y-3.5">
            {/* Upload GIF from Computer */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                1. GIF / Image ፋይል ከኮምፒውተር ይምረጡ (Upload)
              </label>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/gif,image/webp,image/png,image/jpeg"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold transition"
                >
                  {uploading ? "⏳ በመጫን ላይ..." : "📤 Upload GIF / Image"}
                </button>
                <span className="text-[11px] text-slate-500">
                  GIF, WebP, PNG, JPG
                </span>
              </div>
            </div>

            {/* Or Paste Direct URL */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                2. ወይም የGIF / ምስል ሊንክ (URL) ያስገቡ
              </label>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... ወይም /digital-promo.gif"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Promo Title (ርዕስ)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Special Offer"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Click Link (ሲነካ የሚወስድበት ሊንክ)
                </label>
                <input
                  type="text"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="/store/digital"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {message && (
              <div
                className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                  message.type === "ok"
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-rose-50 text-rose-800 border border-rose-200"
                }`}
              >
                {message.text}
              </div>
            )}

            <button
              type="submit"
              disabled={saving || uploading}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-extrabold transition shadow-sm"
            >
              {saving ? "በማስቀመጥ ላይ..." : "💾 Save Digital Promo"}
            </button>
          </div>

          {/* Live Preview Box */}
          <div className="rounded-2xl border border-slate-200 bg-slate-900 p-3.5 flex flex-col justify-between">
            <div className="text-[11px] font-bold text-slate-300 mb-2 flex items-center justify-between">
              <span>Live Preview · በገጹ ላይ የሚታይበት መልክ</span>
              <span className={active ? "text-emerald-400" : "text-slate-400"}>
                {active ? "● ACTIVE" : "○ HIDDEN"}
              </span>
            </div>
            <div className="relative h-40 w-full rounded-xl overflow-hidden bg-slate-950 flex items-center justify-center border border-white/10">
              {previewSrc ? (
                <img
                  src={previewSrc}
                  alt={title || "Promo preview"}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
              ) : (
                <span className="text-xs text-slate-400">No GIF/Image selected</span>
              )}
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
