// src/app/client/login/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import PublicNav from "@/components/public/PublicNav";
import PublicFooter from "@/components/public/PublicFooter";
import { LanguageProvider, useLanguage } from "@/components/public/LanguageProvider";

function ClientLoginForm() {
  const router = useRouter();
  const { lang } = useLanguage();
  const isAm = lang === "am";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/client/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok || data.ok === false) {
        setError(
          data.error ||
            (isAm
              ? "መግባት አልተሳካም፤ ኢሜይል ወይም የይለፍ ቃል ያረጋግጡ።"
              : "Login failed. Please check your email or password.")
        );
        setLoading(false);
        return;
      }

      // ✅ ከሳይን ኢን በኋላ ወደ ሆምፔጅ ይወስዳል
      router.push("/");
      router.refresh();
    } catch {
      setError(
        isAm
          ? "የኔትወርክ ችግር አጋጥሟል፤ እባክዎ እንደገና ይሞክሩ።"
          : "Network error. Please try again."
      );
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 py-12 px-4 flex items-center justify-center">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-lg w-full max-w-md p-6 sm:p-8 space-y-5">
        <div className="text-center">
          <span className="inline-block px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-bold mb-2">
            🔐 {isAm ? "የደንበኛ መግቢያ" : "Client Portal"}
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {isAm ? "ወደ አካውንትዎ ይግቡ" : "Client Login"}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {isAm
              ? "Click Computer Center አካውንትዎን ይክፈቱ"
              : "Sign in to your Click Computer Center account"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {isAm ? "ኢሜይል አድራሻ *" : "Email Address *"}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={isAm ? "ኢሜይልዎን ያስገቡ (name@example.com)" : "name@example.com"}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {isAm ? "የይለፍ ቃል *" : "Password *"}
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isAm ? "የይለፍ ቃልዎን ያስገቡ" : "Enter your password"}
                className="w-full rounded-xl border border-slate-300 pl-3.5 pr-11 py-2.5 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword
                    ? isAm
                      ? "የይለፍ ቃል ደብቅ"
                      : "Hide password"
                    : isAm
                    ? "የይለፍ ቃል አሳይ"
                    : "Show password"
                }
                title={
                  showPassword
                    ? isAm
                      ? "ደብቅ"
                      : "Hide password"
                    : isAm
                    ? "አሳይ"
                    : "Show password"
                }
                className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-500 hover:text-slate-800 transition"
              >
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-2.5">
              ❌ {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm transition disabled:opacity-50"
          >
            {loading
              ? isAm
                ? "በመግባት ላይ..."
                : "Signing in..."
              : isAm
              ? "ግባ"
              : "Login"}
          </button>
        </form>

        <p className="text-center text-xs text-slate-600">
          {isAm ? "አዲስ ደንበኛ ነዎት? " : "New customer? "}
          <Link
            href="/client/signup"
            className="text-sky-700 font-bold hover:underline"
          >
            {isAm ? "አዲስ አካውንት ይክፈቱ (ተመዝገብ)" : "Create an Account (Sign Up)"}
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function ClientLoginPage() {
  return (
    <LanguageProvider>
      <PublicNav />
      <ClientLoginForm />
      <PublicFooter />
    </LanguageProvider>
  );
}
