// src/components/client/InstructorAccountPanel.tsx
"use client";

import { useEffect, useState } from "react";

export default function InstructorAccountPanel() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const [instructor, setInstructor] = useState<any>(null);
  const [courses, setCourses] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    specialization: "",
    photoUrl: "",
    revenueShareMode: "independent_50_50" as "internal" | "independent_50_50",
  });

  async function loadInstructorPortal() {
    setLoading(true);
    try {
      const res = await fetch("/api/client/instructor", { cache: "no-store" });
      if (!res.ok) {
        setLoading(false);
        return;
      }
      const data = await res.json();
      if (data.instructor) {
        setInstructor(data.instructor);
        setForm({
          fullName: data.instructor.fullName || "",
          phone: data.instructor.phone || "",
          specialization: data.instructor.specialization || "",
          photoUrl: data.instructor.photoUrl || "",
          revenueShareMode:
            data.instructor.revenueShareMode || "independent_50_50",
        });
      }
      if (Array.isArray(data.courses)) setCourses(data.courses);
      if (Array.isArray(data.students)) setStudents(data.students);
    } catch {}
    setLoading(false);
  }

  useEffect(() => {
    loadInstructorPortal();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    setError("");
    try {
      const res = await fetch("/api/client/instructor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "ማመልከት አልተሳካም።");
      } else {
        setMsg(
          data.updated
            ? "✅ የአሰልጣኝ ሴቲንጎችዎ በተሳካ ሁኔታ ተዘምነዋል።"
            : "✅ እንደ አሰልጣኝ ለመሆን ማመልከቻዎ ተልኳል! አድሚኑ ሲያጸድቅልዎ ዳሽቦርዱ ይከፈታል።"
        );
        await loadInstructorPortal();
      }
    } catch (err: any) {
      setError(err.message || "Network error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-xs text-slate-500">
        ⏳ የአሰልጣኝ ክፍል በመጫን ላይ...
      </div>
    );
  }

  const isApproved = instructor?.status === "active";
  const isBlocked = instructor?.status === "blocked";
  const availableShare = Math.max(
    0,
    Number(instructor?.balanceEarned || 0) -
      Number(instructor?.balanceWithdrawn || 0)
  );

  return (
    <div className="space-y-6">
      {/* Brand Header Card (Orange + Deep Slate + Emerald) */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-orange-950 text-white p-6 border border-orange-500/30 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-orange-500 text-white">
              👨‍🏫 አሰልጣኝ ክፍል (Instructor Portal)
            </span>
            <h2 className="text-xl font-bold mt-2">
              {!instructor
                ? "አሰልጣኝ መሆን ይፈልጋሉ?"
                : isApproved
                ? `እንኳን ደህና መጡ — ${instructor.fullName}`
                : isBlocked
                ? "የአሰልጣኝ አካውንት ታግዷል"
                : "የአሰልጣኝ ማመልከቻ በመጠባበቅ ላይ"}
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              {!instructor
                ? "በዚሁ አካውንትዎ አሰልጣኝ ለመሆን ያመልክቱ፤ ፍቃድ ሲያገኙ ኮርሶች፣ ተማሪዎች እና የ50% ገቢ ዳሽቦርድ ይከፈትልዎታል።"
                : isApproved
                ? `የ50% የገቢ ድርሻዎ: ${availableShare.toLocaleString()} ETB · የተመደቡ ኮርሶች: ${
                    courses.length
                  }`
                : "አድሚኑ ማመልከቻዎን አረጋግጦ ፍቃድ ሲሰጥ ተጨማሪ ዳሽቦርድና ሴቲንጎች እዚህ ይታያሉ።"}
            </p>
          </div>

          {isApproved && (
            <div className="bg-white/10 backdrop-blur rounded-2xl px-4 py-3 text-right border border-orange-400/30">
              <p className="text-[11px] text-orange-200">50% ቀሪ ገቢ (Balance)</p>
              <p className="text-xl font-extrabold text-orange-400">
                {availableShare.toLocaleString()} ETB
              </p>
            </div>
          )}
        </div>
      </div>

      {msg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold">
          {msg}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-semibold">
          {error}
        </div>
      )}

      {/* Approved Instructor Dashboard (Assigned Courses & Active Students) */}
      {isApproved && (
        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-bold text-slate-900 text-sm">
              📚 የተመደቡልዎት ኮርሶች ({courses.length})
            </h3>
            {courses.length === 0 ? (
              <p className="text-xs text-slate-500">
                ገና የተመደበ ኮርስ የለም፤ አድሚኑ ኮርስ ሲመድብልዎ እዚህ ይታያል።
              </p>
            ) : (
              <ul className="space-y-2 text-xs">
                {courses.map((c) => (
                  <li
                    key={c.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                  >
                    <span className="font-bold text-slate-900">
                      {c.titleAm} / {c.titleEn}
                    </span>
                    <span className="text-orange-600 font-bold">
                      {Number(c.fee || 0).toLocaleString()} ETB
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-bold text-slate-900 text-sm">
              👨‍🎓 በሂደት ላይ ያሉ ሰልጣኞች ({students.length})
            </h3>
            {students.length === 0 ? (
              <p className="text-xs text-slate-500">
                በአሁኑ ወቅት በሂደት ላይ ያለ ሰልጣኝ የለም።
              </p>
            ) : (
              <div className="space-y-2 text-xs max-h-60 overflow-y-auto">
                {students.map((s) => (
                  <div
                    key={s.enrollmentId}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-bold text-slate-900">
                        {s.studentName}
                      </p>
                      <p className="text-slate-500">{s.courseTitle}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-emerald-700">
                        {s.score ? `${s.score}/100` : "ውጤት አልተሞላም"}
                      </p>
                      {Number(s.instructorShareEarned || 0) > 0 && (
                        <p className="text-[11px] text-orange-600 font-semibold">
                          50% ድርሻ:{" "}
                          {Number(s.instructorShareEarned).toLocaleString()} ETB
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Instructor Application / Settings Form (No re-login needed) */}
      {!isBlocked && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900 text-sm">
              {!instructor
                ? "📝 የአሰልጣኝነት ማመልከቻ ቅጽ"
                : "⚙️ የአሰልጣኝ ሴቲንጎች (Instructor Settings)"}
            </h3>
            {instructor && (
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  isApproved
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-orange-100 text-orange-800"
                }`}
              >
                {instructor.status}
              </span>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                ሙሉ ስም *
              </label>
              <input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                ስልክ ቁጥር *
              </label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                ስፔሻላይዜሽን / የሚያሰለጥኑት ዘርፍ
              </label>
              <input
                placeholder="e.g. Web Development, Graphic Design"
                value={form.specialization}
                onChange={(e) =>
                  setForm({ ...form, specialization: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                ጉርድ ፎቶ URL
              </label>
              <input
                placeholder="https://..."
                value={form.photoUrl}
                onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                የክፍያ ስምምነት ምርጫ
              </label>
              <select
                value={form.revenueShareMode}
                onChange={(e) =>
                  setForm({
                    ...form,
                    revenueShareMode: e.target.value as any,
                  })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              >
                <option value="independent_50_50">
                  በግል ማሰልጠን — 50% የገቢ ድርሻ (50/50 Revenue Share)
                </option>
                <option value="internal">
                  የተቋም አሰልጣኝ (Center Instructor)
                </option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white text-xs font-bold rounded-xl transition"
          >
            {saving
              ? "በመላክ ላይ..."
              : !instructor
              ? "🚀 አሰልጣኝ ለመሆን አመልክት"
              : "💾 የአሰልጣኝ ሴቲንጎችን አስቀምጥ"}
          </button>
        </form>
      )}
    </div>
  );
}
