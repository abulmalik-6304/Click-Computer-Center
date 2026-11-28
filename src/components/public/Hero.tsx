// src/components/public/Hero.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "./LanguageProvider";
import { toDriveImageUrl } from "@/lib/drive-url";

interface PosterItem {
  id: string;
  title?: string;
  subtitle?: string;
  imageUrl: string;
  linkUrl?: string;
}

export default function Hero({ posters = [] }: { posters?: PosterItem[] }) {
  const { t } = useLanguage();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (posters.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % posters.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [posters.length]);

  const currentPoster = posters.length > 0 ? posters[index % posters.length] : null;

  return (
    <div className="space-y-6">
      {/* Auto-Sliding Poster Carousel (when posters exist) */}
      {currentPoster && (
        <div className="relative rounded-2xl overflow-hidden border border-white/15 shadow-2xl bg-slate-900 group">
          <Link href={currentPoster.linkUrl || "/store"} className="block relative aspect-[16/8] sm:aspect-[16/7] w-full">
            <img
              src={toDriveImageUrl(currentPoster.imageUrl)}
              alt={currentPoster.title || "Click Computer Center"}
              className="w-full h-full object-cover transition-all duration-700"
            />
            {(currentPoster.title || currentPoster.subtitle) && (
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent p-4 sm:p-6">
                {currentPoster.title && (
                  <h2 className="text-lg sm:text-2xl font-extrabold text-white">
                    {currentPoster.title}
                  </h2>
                )}
                {currentPoster.subtitle && (
                  <p className="text-xs sm:text-sm text-sky-200 mt-1">
                    {currentPoster.subtitle}
                  </p>
                )}
              </div>
            )}
          </Link>

          {posters.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setIndex((prev) => (prev - 1 + posters.length) % posters.length)
                }
                aria-label="Previous poster"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => setIndex((prev) => (prev + 1) % posters.length)}
                aria-label="Next poster"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
              >
                ›
              </button>
              <div className="absolute bottom-3 right-4 flex items-center gap-1.5 z-10">
                {posters.map((p, i) => (
                  <button
                    key={p.id || i}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Slide ${i + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      i === index % posters.length
                        ? "w-6 bg-orange-500"
                        : "w-2 bg-white/50 hover:bg-white/80"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Brand Hero Copy */}
      <div className="relative">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-sky-500/20 border border-sky-400/30 backdrop-blur-sm mb-4">
          <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
          <span className="text-xs font-semibold text-sky-200">
            {t("hero.badge")}
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight mb-4">
          <span className="bg-gradient-to-r from-white via-sky-200 to-orange-300 bg-clip-text text-transparent">
            {t("hero.title1")}
          </span>
          <br />
          <span className="text-slate-300 text-xl sm:text-2xl lg:text-3xl font-medium">
            {t("hero.title2")}
          </span>
        </h1>

        <p className="text-base sm:text-lg text-slate-300 mb-6 max-w-xl">
          {t("hero.desc")}
        </p>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/store/digital"
            className="px-5 py-2.5 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white font-semibold rounded-xl shadow-lg shadow-sky-500/30 transition text-sm"
          >
            {t("hero.cta1")}
          </Link>
          <Link
            href="/store"
            className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl shadow-lg shadow-orange-500/30 transition text-sm"
          >
            {t("hero.cta2")}
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-sky-200/80">
          <span>{t("hero.trust1")}</span>
          <span>{t("hero.trust2")}</span>
          <span>{t("hero.trust3")}</span>
        </div>
      </div>
    </div>
  );
}
