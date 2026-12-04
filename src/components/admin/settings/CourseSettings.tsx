// src/components/admin/settings/CourseSettings.tsx
"use client";

import { useEffect, useState } from "react";

interface CourseSettingsData {
  minWithdrawalAmount: number;
  defaultRevenueSharePercent: number;
  updatedAt: string;
}

export default function CourseSettings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [data, setData] = useState<CourseSettingsData>({
    minWithdrawalAmount: 100,
    defaultRevenueSharePercent: 50,
    updatedAt: "",
  });

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        if (d.settings) {
          setData({
            minWithdrawalAmount: Number(d.settings.minWithdrawalAmount || 100),
            defaultRevenueSharePercent: Number(
              d.settings.defaultRevenueSharePercent || 50
            ),
            updatedAt: String(d.settings.updatedAt || ""),
          });
        }
      }
    } catch {}
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          minWithdrawalAmount: Number(data.minWithdrawalAmount),
          defaultRevenueSharePercent: Number(data.defaultRevenueSharePercent),
        }),
      });
      const d = await res.json();
      if (d.ok) {
        setMsg("✅ ቅንብሮቹ በስኬት ተቀምጠዋል!");
        await load();
      } else {
        setMsg(`❌ ${d.error || "ማስቀመጥ አልተሳካም"}`);
      }
    } catch (err: any) {
      setMsg(`❌ ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-500">
        በመጫን ላይ...
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSave}
      className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
    >
      <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
        <span className="text-2xl">🎓</span>
        <div>
          <h2 className="text-sm font-extrabold text-slate-900">
            የኮርስ እና የአሰልጣኝ ቅንብሮች
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            የገቢ ድርሻ እና የ Withdrawal ቅንብሮች
          </p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1.5">
            💸 ዝቅተኛ የ Withdrawal መጠን (ETB)
          </label>
          <input
            type="number"
            min={0}
            step={50}
            required
            value={data.minWithdrawalAmount}
            onChange={(e) =>
              setData({
                ...data,
                minWithdrawalAmount: Number(e.target.value),
              })
            }
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-orange-500 outline-none"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            አሰልጣኝ ከዚህ በታች ማውጣት አይችልም።
          </p>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1.5">
            📊 ነባሪ የ Revenue Share %
          </label>
          <input
            type="number"
            min={0}
            max={100}
            step={5}
            required
            value={data.defaultRevenueSharePercent}
            onChange={(e) =>
              setData({
                ...data,
                defaultRevenueSharePercent: Number(e.target.value),
              })
            }
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-orange-500 outline-none"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            አዲስ አሰልጣኝ ሲመዘገብ የሚጠቀመው ነባሪ %።
          </p>
        </div>
      </div>

      {data.updatedAt && (
        <p className="text-[11px] text-slate-400">
          🕐 የመጨረሻ ማሻሻያ: {data.updatedAt.slice(0, 16).replace("T", " ")}
        </p>
      )}

      {msg && (
        <p
          className={`text-xs font-bold rounded-lg px-3 py-2 ${
            msg.startsWith("✅")
              ? "bg-emerald-50 text-emerald-700"
              : "bg-rose-50 text-rose-700"
          }`}
        >
          {msg}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold shadow-sm transition disabled:opacity-50"
        >
          {saving ? "⏳ በማስቀመጥ ላይ..." : "💾 ቅንብሮችን አስቀምጥ"}
        </button>
        <button
          type="button"
          onClick={load}
          disabled={saving}
          className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-bold hover:bg-slate-50 disabled:opacity-50"
        >
          ↻ ዳግም ጫን
        </button>
      </div>
    </form>
  );
}
