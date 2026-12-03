// src/components/public/PublicNav.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLanguage } from "./LanguageProvider";

interface ClientUser {
  fullName: string;
  email: string;
  isInstructor?: boolean;
}

// ✅ Cookie በ client-side ማንበብ
function getCookie(name: string): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(
    new RegExp("(^| )" + name + "=([^;]+)")
  );
  return match ? decodeURIComponent(match[2]) : "";
}

// ✅ የመጀመሪያ ሁኔታ — cookie ካለ ወዲያውኑ ተጠቃሚ ነው
function getInitialUser(): ClientUser | null {
  if (typeof document === "undefined") return null;
  const authFlag = getCookie("client_auth");
  const emailCookie = getCookie("client_email");
  if (authFlag === "true" && emailCookie) {
    // ✅ Cookie አለ — ወዲያውኑ "ዳሽቦርድ" እናሳይ (ስሙን ግን ከ API እንጠብቅ)
    return { fullName: "", email: emailCookie, isInstructor: false };
  }
  return null;
}

export default function PublicNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, setLang, t } = useLanguage();
  const [open, setOpen] = useState(false);

  // ✅ ወሳኝ: cookie ካለ ወዲያውኑ ይታወቃል (flash የለም)
  const [clientUser, setClientUser] = useState<ClientUser | null>(
    getInitialUser
  );
  const [authChecked, setAuthChecked] = useState(false);

  async function refreshClientUser() {
    try {
      const res = await fetch("/api/client/me", { cache: "no-store" });
      const data = await res.json();
      if (data?.authenticated && data?.customer) {
        setClientUser(data.customer);
        // ✅ localStorage ላይ ምልክት አስቀምጥ
        try {
          localStorage.setItem("client_logged_in", "true");
        } catch {}
      } else {
        setClientUser(null);
        try {
          localStorage.removeItem("client_logged_in");
        } catch {}
      }
    } catch {
      // ✅ Error ከሆነ cookie ላይ ተመስርተን እንቀጥል
    } finally {
      setAuthChecked(true);
    }
  }

  // ✅ pathname ሲቀየር refresh
  useEffect(() => {
    refreshClientUser();
  }, [pathname]);

  // ✅ ሎግ ኢን / ሎግ አውት ሲደረግ ወዲያውኑ refresh
  useEffect(() => {
    function handleAuthChange() {
      // ✅ ወዲያውኑ cookie አንብብ
      const newUser = getInitialUser();
      setClientUser(newUser);
      // ✅ ከ API ደግሞ አረጋግጥ
      refreshClientUser();
    }
    window.addEventListener("client-auth-changed", handleAuthChange);
    window.addEventListener("storage", handleAuthChange);
    return () => {
      window.removeEventListener("client-auth-changed", handleAuthChange);
      window.removeEventListener("storage", handleAuthChange);
    };
  }, []);

  async function handleClientLogout() {
    await fetch("/api/client/logout", { method: "POST" });
    setClientUser(null);
    setOpen(false);
    try {
      localStorage.removeItem("client_logged_in");
    } catch {}
    window.dispatchEvent(new Event("client-auth-changed"));
    router.push("/");
    router.refresh();
  }

  const NAV = [
    { href: "/", label: t("nav.home") },
    { href: "/store", label: t("nav.store") },
    { href: "/store/digital", label: t("nav.digital") },
    { href: "/courses", label: t("nav.courses") },
    { href: "/contact", label: t("nav.contact") },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-11 h-11 rounded-xl bg-white border border-slate-200/80 p-1 flex items-center justify-center shadow-sm group-hover:shadow transition overflow-hidden shrink-0">
              <img
                src="/logo.png"
                alt="Click Computer Center"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="leading-tight">
              <p className="font-extrabold text-base tracking-tight">
                <span className="text-orange-500">CLICK</span>{" "}
                <span className="text-sky-700">COMPUTER</span>
              </p>
              <p className="text-[11px] font-medium text-slate-500 hidden sm:block">
                Training, Maintenance &amp; Sales
              </p>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {NAV.map((n) => {
              const active =
                pathname === n.href ||
                (n.href !== "/" &&
                  n.href !== "/store" &&
                  pathname?.startsWith(n.href + "/"));
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition ${
                    active
                      ? "bg-sky-50 text-sky-700 border border-sky-200/70"
                      : "text-slate-700 hover:bg-slate-100 hover:text-sky-700"
                  }`}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {/* Language toggle */}
            <div className="flex items-center bg-slate-100 rounded-lg p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setLang("am")}
                className={`px-2.5 py-1 rounded-md transition ${
                  lang === "am"
                    ? "bg-sky-600 text-white shadow-sm"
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
                    ? "bg-sky-600 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                EN
              </button>
            </div>

            {/* ✅ Auth buttons — flash የለም */}
            {!authChecked && !clientUser ? (
              // ✅ Skeleton — ገና አልተረጋገጠም
              <div className="hidden sm:flex items-center gap-2">
                <div className="w-20 h-9 bg-slate-100 rounded-lg animate-pulse" />
                <div className="w-24 h-9 bg-slate-100 rounded-lg animate-pulse" />
              </div>
            ) : clientUser ? (
              // ✅ ተጠቃሚ ነው
              <>
                <Link
                  href="/client/dashboard"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg transition"
                >
                  👤 {lang === "am" ? "ዳሽቦርድ" : "Dashboard"}
                  {clientUser.isInstructor && (
                    <span className="ml-1 px-1.5 py-0.5 rounded-md bg-orange-100 text-orange-700 text-[10px] font-bold">
                      👨‍🏫
                    </span>
                  )}
                </Link>
                <button
                  type="button"
                  onClick={handleClientLogout}
                  className="hidden sm:inline-flex items-center gap-1 px-3.5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 rounded-lg shadow-sm transition"
                >
                  {t("nav.logout")}
                </button>
              </>
            ) : (
              // ✅ ተጠቃሚ አይደለም
              <>
                <Link
                  href="/client/login"
                  className="hidden sm:inline-flex items-center gap-1 px-3.5 py-2 text-sm font-semibold text-sky-700 hover:bg-sky-50 rounded-lg transition"
                >
                  {t("nav.login")}
                </Link>
                <Link
                  href="/client/signup"
                  className="hidden sm:inline-flex items-center gap-1 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 rounded-lg shadow-sm transition"
                >
                  {t("nav.signup")}
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setOpen((s) => !s)}
              className="lg:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-lg"
              aria-label="Menu"
            >
              {open ? "✕" : "☰"}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {open && (
          <div className="lg:hidden pb-4 space-y-1 border-t border-slate-100 pt-2">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className="block px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-700"
              >
                {n.label}
              </Link>
            ))}

            {clientUser ? (
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link
                  href="/client/dashboard"
                  onClick={() => setOpen(false)}
                  className="py-2.5 rounded-lg text-sm font-semibold text-sky-700 bg-sky-50 text-center"
                >
                  👤 {lang === "am" ? "ዳሽቦርድ" : "Dashboard"}
                </Link>
                <button
                  type="button"
                  onClick={handleClientLogout}
                  className="py-2.5 rounded-lg text-sm font-semibold text-white bg-orange-500 text-center"
                >
                  {t("nav.logout")}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link
                  href="/client/login"
                  onClick={() => setOpen(false)}
                  className="py-2.5 rounded-lg text-sm font-semibold text-sky-700 bg-sky-50 text-center"
                >
                  {t("nav.login")}
                </Link>
                <Link
                  href="/client/signup"
                  onClick={() => setOpen(false)}
                  className="py-2.5 rounded-lg text-sm font-semibold text-white bg-orange-500 text-center"
                >
                  {t("nav.signup")}
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
