// src/components/public/SiteTopNav.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

export default function SiteTopNav({
  lang = "am",
  onToggleLang,
  onOpenDashboard,
  isAuthenticated = false,
}: {
  lang?: "am" | "en";
  onToggleLang?: () => void;
  onOpenDashboard?: () => void;
  isAuthenticated?: boolean;
}) {
  const pathname = usePathname();

  const links = [
    { href: "/", label: lang === "am" ? "Home" : "Home" },
    { href: "/store", label: "Store" },
    { href: "/digital", label: "Digital" },
    { href: "/courses", label: "Courses" },
    { href: "/contact", label: "Contact" },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-sky-100 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-900 to-sky-600 text-white font-extrabold flex items-center justify-center text-sm shadow-2xs">
            CC
          </div>
          <div className="leading-tight">
            <p className="text-sm font-extrabold text-blue-950">
              Click Computer Center
            </p>
            <p className="text-[10px] font-semibold text-sky-700">
              Training, Maintenance &amp; Sales
            </p>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1 text-xs font-bold">
          {links.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`px-3 py-2 rounded-xl transition ${
                  active
                    ? "bg-blue-600 text-white"
                    : "text-slate-700 hover:bg-sky-50 hover:text-blue-800"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 text-xs font-bold shrink-0">
          {onToggleLang && (
            <button
              type="button"
              onClick={onToggleLang}
              className="px-2.5 py-1.5 rounded-lg border border-sky-200 text-blue-900 hover:bg-sky-50"
            >
              {lang === "am" ? "EN" : "አማ"}
            </button>
          )}

          {onOpenDashboard ? (
            <button
              type="button"
              onClick={onOpenDashboard}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-2xs"
            >
              👤 Dashboard
            </button>
          ) : (
            <Link
              href="/#dashboard"
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-2xs"
            >
              👤 Dashboard
            </Link>
          )}

          {isAuthenticated && (
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/" })}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200"
            >
              Logout
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
