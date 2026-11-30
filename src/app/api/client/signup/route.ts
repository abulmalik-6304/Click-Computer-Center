// src/app/client/signup/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import PublicNav from "@/components/public/PublicNav";
import PublicFooter from "@/components/public/PublicFooter";
import {
  LanguageProvider,
  useLanguage,
} from "@/components/public/LanguageProvider";

function isValidPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-()]/g, "");
  return (
    /^(\+?251|0)?[79]\d{8}$/.test(cleaned) || /^\+?\d{8,15}$/.test(cleaned)
  );
}

function ClientSignupForm() {
  const router = useRouter();
  const { lang } = useLanguage();
  const isAm = lang === "am";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      setError(isAm ? "ሙሉ ስም ማስገባት ግዴታ ነው።" : "Full name is required.");
      return;
    }

    if (!trimmedPhone || !isValidPhone(trimmedPhone)) {
      setError(
        isAm
          ? "መመዝገብ ለመጀመር ትክክለኛ የስልክ ቁጥር ማስገባት ግዴታ ነው (ለምሳሌ 0912345678 ወይም +251912345678)።"
          : "A valid phone number is required to sign up (e.g. 0912345678 or +251912345678)."
      );
      return;
    }

    if (password.length < 6) {
      setError(
        isAm
          ? "የይለፍ ቃል ቢያንስ 6 ፊደላት ወይም ቁጥሮች መሆን አለበት።"
          : "Password must be at least 6 characters."
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/client/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: trimmedName,
          email: trimmedEmail,
          password,
          phone: trimmedPhone,
          address: address.trim(),
          city: city.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error ||
            (isAm
              ? "ምዝገባው አልተሳካም፤ እባክዎ መረጃዎን ያረጋግጡ።"
              : "Sign up failed. Please check your details.")
        );
        setLoading(false);
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const nextPath = params.get("next") || "/client/dashboard";
      router.push(nextPath);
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
      <div className="bg-white rounded-2xl border border-slate-200 shadow-lg w-full max-w-lg p-6 sm:p-8 space-y-5">
        <div className="text-center">
          <span className="inline-block px-3 py-1 rounded-full bg-orange-50 text-orange-700 text-xs font-bold mb-2">
            👤 {isAm ? "የደንበኛ ምዝገባ" : "Client Registration"}
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {isAm ? "አዲስ የደንበኛ አካውንት ይክፈቱ" : "Create Client Account"}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {isAm
              ? "ስም፣ ኢሜይል፣ ትክክለኛ ስልክ ቁጥር እና የይለፍ ቃል በማስገባት አካውንት ይክፈቱ"
              : "Enter your name, email, valid phone number, and password to register"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {isAm ? "ሙሉ ስም *" : "Full Name *"}
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={isAm ? "ሙሉ ስምዎን ያስገቡ" : "Enter your full name"}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isAm ? "ኢሜይል *" : "Email *"}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isAm ? "ስልክ ቁጥር *" : "Phone Number *"}
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0912345678 / +2519..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isAm ? "ከተማ" : "City"}
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={
                  isAm ? "ለምሳሌ፡ ቻግኒ / አዲስ አበባ" : "e.g. Chagni / Addis Ababa"
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isAm ? "አድራሻ" : "Address"}
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={isAm ? "ቀበሌ / ሰፈር" : "Kebele / Street"}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {isAm ? "የይለፍ ቃል *" : "Password *"}
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                isAm ? "ቢያንስ 6 ፊደላት ወይም ቁጥሮች" : "At least 6 characters"
              }
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
            />
          </div>

          {error && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-2.5">
              ❌ {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold text-sm transition disabled:opacity-50"
          >
            {loading
              ? isAm
                ? "አካውንት በመፍጠር ላይ..."
                : "Creating Account..."
              : isAm
              ? "ተመዝገብ"
              : "Sign Up"}
          </button>
        </form>

        <p className="text-center text-xs text-slate-600">
          {isAm ? "ቀድሞ አካውንት አለዎት? " : "Already have an account? "}
          <Link
            href="/client/login"
            className="text-sky-700 font-bold hover:underline"
          >
            {isAm ? "ይግቡ (Login)" : "Log In"}
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function ClientSignupPage() {
  return (
    <LanguageProvider>
      <PublicNav />
      <ClientSignupForm />
      <PublicFooter />
    </LanguageProvider>
  );
}
