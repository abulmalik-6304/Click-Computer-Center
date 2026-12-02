// src/app/courses/instructor/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function InstructorAuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("register");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
  });

  const [regForm, setRegForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    specialization: "",
    photoUrl: "",
    revenueShareMode: "independent_50_50" as "internal" | "independent_50_50",
  });

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const res = await fetch("/api/instructor/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "መግባት አልተሳካም።");
      } else {
        router.push("/admin/courses");
      }
    } catch (err: any) {
      setError(err.message || "Network error");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const res = await fetch("/api/instructor/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(regForm),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "ምዝገባ አልተሳካም።");
      } else {
        setSuccess(
          "✅ ምዝገባዎ በተሳካ ሁኔታ ተልኳል! አድሚኑ ካጸደቀ በኋላ በ 'መግቢያ (Login)' ገብተው ኮርሶችና ሰልጣኞች ማስተዳደር ይችላሉ።"
        );
        setMode("login");
        setLoginForm({ email: regForm.email, password: "" });
      }
    } catch (err: any) {
      setError(err.message || "Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white py-12 px-4 flex items-center justify-center">
      <div className="max-w-lg w-full bg-slate-900 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Click Computer Center · Instructors
            </p>
            <h1 className="text-2xl font-bold mt-1">
              {mode === "register"
                ? "👨‍🏫 የአሰልጣኞች ምዝገባ (Register)"
                : "🔐 የአሰልጣኞች መግቢያ (Login)"}
            </h1>
          </div>
          <Link
            href="/courses"
            className="text-xs text-slate-400 hover:text-white"
          >
            ← ኮርሶች
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2 bg-slate-800/80 p-1 rounded-2xl text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            className={`py-2.5 rounded-xl transition ${
              mode === "register"
                ? "bg-emerald-600 text-white"
                : "text-slate-300 hover:text-white"
            }`}
          >
            📝 አዲስ አሰልጣኝ ይመዝገቡ
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`py-2.5 rounded-xl transition ${
              mode === "login"
                ? "bg-emerald-600 text-white"
                : "text-slate-300 hover:text-white"
            }`}
          >
            🔑 መግቢያ (Login)
          </button>
        </div>

        {success && (
          <div className="p-3.5 rounded-2xl bg-emerald-950 border border-emerald-500/40 text-emerald-200 text-xs leading-relaxed">
            {success}
          </div>
        )}
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-950 border border-rose-500/40 text-rose-200 text-xs leading-relaxed">
            {error}
          </div>
        )}

        {mode === "login" ? (
          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                ኢሜይል (Email) *
              </label>
              <input
                type="email"
                required
                value={loginForm.email}
                onChange={(e) =>
                  setLoginForm({ ...loginForm, email: e.target.value })
                }
                className="w-full rounded-xl bg-slate-800 border border-white/10 px-3.5 py-2.5 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                የይለፍ ቃል (Password) *
              </label>
              <input
                type="password"
                required
                value={loginForm.password}
                onChange={(e) =>
                  setLoginForm({ ...loginForm, password: e.target.value })
                }
                className="w-full rounded-xl bg-slate-800 border border-white/10 px-3.5 py-2.5 text-white"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold rounded-xl transition"
            >
              {loading ? "በመግባት ላይ..." : "🚀 ወደ አሰልጣኝ ዳሽቦርድ ግባ"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                ሙሉ ስም (Full Name) *
              </label>
              <input
                type="text"
                required
                value={regForm.fullName}
                onChange={(e) =>
                  setRegForm({ ...regForm, fullName: e.target.value })
                }
                className="w-full rounded-xl bg-slate-800 border border-white/10 px-3.5 py-2.5 text-white"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  ኢሜይል (Email) *
                </label>
                <input
                  type="email"
                  required
                  value={regForm.email}
                  onChange={(e) =>
                    setRegForm({ ...regForm, email: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-800 border border-white/10 px-3.5 py-2.5 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  ስልክ ቁጥር (Phone) *
                </label>
                <input
                  type="tel"
                  required
                  value={regForm.phone}
                  onChange={(e) =>
                    setRegForm({ ...regForm, phone: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-800 border border-white/10 px-3.5 py-2.5 text-white"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  ስፔሻላይዜሽን / ክህሎት
                </label>
                <input
                  type="text"
                  placeholder="e.g. Graphic Design, Coding"
                  value={regForm.specialization}
                  onChange={(e) =>
                    setRegForm({ ...regForm, specialization: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-800 border border-white/10 px-3.5 py-2.5 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  ጉርድ ፎቶ URL (Photo)
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={regForm.photoUrl}
                  onChange={(e) =>
                    setRegForm({ ...regForm, photoUrl: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-800 border border-white/10 px-3.5 py-2.5 text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                የአሰራር ስምምነት (Partnership Mode)
              </label>
              <select
                value={regForm.revenueShareMode}
                onChange={(e) =>
                  setRegForm({
                    ...regForm,
                    revenueShareMode: e.target.value as any,
                  })
                }
                className="w-full rounded-xl bg-slate-800 border border-white/10 px-3.5 py-2.5 text-white"
              >
                <option value="independent_50_50">
                  በግል ማሰልጠን — 50% የገቢ ድርሻ (50/50 Revenue Share)
                </option>
                <option value="internal">
                  የተቋም ስልጠና አሰልጣኝ (Center Instructor)
                </option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                የይለፍ ቃል (Password - 6+ chars) *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={regForm.password}
                onChange={(e) =>
                  setRegForm({ ...regForm, password: e.target.value })
                }
                className="w-full rounded-xl bg-slate-800 border border-white/10 px-3.5 py-2.5 text-white"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold rounded-xl transition"
            >
              {loading ? "በመላክ ላይ..." : "✅ እንደ አሰልጣኝ ይመዝገቡ"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
