// src/app/client/dashboard/ClientDashboardClient.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function ClientDashboardClient({
  customer,
  courses,
}: {
  customer: any;
  courses: any[];
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(customer.fullName || "");
  const [phone, setPhone] = useState(customer.phone || "");
  const [city, setCity] = useState(customer.city || "");
  const [address, setAddress] = useState(customer.address || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/client/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone, city, address }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(`❌ ${data.error || "Update failed"}`);
      } else {
        setMessage("✅ Profile updated successfully!");
        router.refresh();
      }
    } catch {
      setMessage("❌ Network error");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/client/logout", { method: "POST" });
    router.push("/client/login");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Top Welcome Banner */}
        <div className="bg-gradient-to-r from-sky-700 via-blue-700 to-sky-800 text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-sky-200 font-semibold">
              Client ID: {customer.customerId}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
              እንኳን ደህና መጡ፣ {fullName}!
            </h1>
            <p className="text-sm text-sky-100 mt-0.5">
              {customer.email} {phone ? `· ${phone}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/store/digital"
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition"
            >
              💎 Digital Store
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition"
            >
              Logout / ውጣ
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Profile Settings Card */}
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3.5"
          >
            <h2 className="text-base font-extrabold text-slate-900">
              👤 My Profile / የግል መረጃ
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Full Name / ሙሉ ስም
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Phone / ስልክ
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                City / ከተማ
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Address / አድራሻ
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {message && (
              <p className="text-xs font-semibold text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes / አስቀምጥ"}
            </button>
          </form>

          {/* Courses from Web_Courses_TBL */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                🎓 Available Courses / የትምህርት ኮርሶች ({courses.length})
              </h2>
            </div>

            {courses.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                በአሁኑ ሰዓት በ `Web_Courses_TBL` ውስጥ የተመዘገበ ንቁ ኮርስ የለም።
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {courses.map((course) => (
                  <div
                    key={course.courseId || course.titleEn}
                    className="rounded-xl border border-slate-200 p-4 hover:border-sky-400 transition flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-2xl">{course.icon || "🎓"}</span>
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-sky-50 text-sky-700">
                          {Number(course.fee || 0).toLocaleString()} ETB
                        </span>
                      </div>
                      <h3 className="font-bold text-slate-900 mt-2">
                        {course.titleAm || course.titleEn}
                      </h3>
                      {course.titleEn && course.titleAm && (
                        <p className="text-xs text-slate-400">{course.titleEn}</p>
                      )}
                      <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">
                        {course.descriptionAm || course.descriptionEn}
                      </p>
                    </div>

                    <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>⏱ {course.durationAm || course.durationEn || "—"}</span>
                      <span>📊 {course.levelAm || course.levelEn || "—"}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
