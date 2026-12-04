// src/app/admin/instructors/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

interface Instructor {
  instructorId: string;
  fullName: string;
  email: string;
  phone: string;
  specialization: string;
  status: string;
  revenueShareMode: string;
  revenueSharePercent: number;
  balanceEarned: number;
  balanceWithdrawn: number;
  pendingWithdrawalAmount: number;
  assignedCourseIds: string[];
  photoUrl?: string;
}

export default function AdminInstructorsPage() {
  const [loading, setLoading] = useState(true);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "pending" | "revoked">("all");
  const [selected, setSelected] = useState<Instructor | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  // Edit form state
  const [editPct, setEditPct] = useState(50);
  const [editMode, setEditMode] = useState<"internal" | "independent_50_50">("independent_50_50");

  async function load() {
    setLoading(true);
    try {
      const [listRes, revRes] = await Promise.all([
        fetch("/api/admin/instructors", { cache: "no-store" }),
        fetch("/api/admin/instructors/revenue", { cache: "no-store" }),
      ]);
      const listData = await listRes.json();
      const revData = await revRes.json();

      const revMap: Record<string, any> = {};
      if (Array.isArray(revData.data)) {
        for (const r of revData.data) {
          revMap[r.instructorId] = r;
        }
      }

      if (Array.isArray(listData.instructors)) {
        setInstructors(
          listData.instructors.map((i: any) => ({
            ...i,
            revenueShareMode:
              revMap[i.instructorId]?.revenueShareMode ||
              i.revenueShareMode ||
              "internal",
            revenueSharePercent:
              revMap[i.instructorId]?.revenueSharePercent || 50,
            balanceEarned: revMap[i.instructorId]?.balanceEarned || 0,
            balanceWithdrawn: revMap[i.instructorId]?.balanceWithdrawn || 0,
            pendingWithdrawalAmount:
              revMap[i.instructorId]?.pendingWithdrawalAmount || 0,
          }))
        );
      }
    } catch {}
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return instructors.filter((i) => {
      if (filter !== "all" && i.status !== filter) return false;
      if (!q) return true;
      return (
        i.fullName.toLowerCase().includes(q) ||
        i.email.toLowerCase().includes(q) ||
        i.phone.toLowerCase().includes(q) ||
        i.specialization.toLowerCase().includes(q)
      );
    });
  }, [instructors, filter, search]);

  const stats = useMemo(() => {
    return {
      total: instructors.length,
      active: instructors.filter((i) => i.status === "active").length,
      pending: instructors.filter((i) => i.status === "pending").length,
      revoked: instructors.filter((i) => i.status === "revoked").length,
      totalEarned: instructors.reduce((s, i) => s + i.balanceEarned, 0),
      totalWithdrawn: instructors.reduce((s, i) => s + i.balanceWithdrawn, 0),
    };
  }, [instructors]);

  async function handleSavePercent() {
    if (!selected) return;
    setBusy(selected.instructorId);
    setMsg("");
    try {
      const res = await fetch("/api/admin/instructors/revenue", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instructorId: selected.instructorId,
          revenueShareMode: editMode,
          revenueSharePercent: editPct,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setMsg(`✅ ${selected.fullName} — ${editPct}% (${editMode}) ተቀምጧል!`);
        await load();
        setSelected(null);
      } else {
        setMsg(`❌ ${data.error || "Failed"}`);
      }
    } finally {
      setBusy(null);
    }
  }

  async function handleRevoke(instructor: Instructor) {
    if (!confirm(`"${instructor.fullName}" ፈቃድ ማንሳት እርግጠኛ ነህ?`)) return;
    setBusy(instructor.instructorId);
    setMsg("");
    try {
      const res = await fetch("/api/admin/instructors/revoke", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instructorId: instructor.instructorId }),
      });
      const data = await res.json();
      if (data.ok) {
        setMsg(`🚫 ${instructor.fullName} ፈቃድ ተነስቷል (revoked).`);
        await load();
      } else {
        setMsg(`❌ ${data.error || "Failed"}`);
      }
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete(instructor: Instructor) {
    if (
      !confirm(
        `"${instructor.fullName}" ሙሉ በሙሉ መሰረዝ እርግጠኛ ነህ? ይህ ተመላሽ አይደለም!`
      )
    )
      return;
    setBusy(instructor.instructorId);
    setMsg("");
    try {
      const res = await fetch(
        `/api/admin/instructors/revoke?instructorId=${encodeURIComponent(
          instructor.instructorId
        )}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (data.ok) {
        setMsg(`🗑️ ${instructor.fullName} ሙሉ በሙሉ ተሰርዟል.`);
        await load();
      } else {
        setMsg(`❌ ${data.error || "Failed"}`);
      }
    } finally {
      setBusy(null);
    }
  }

  async function handleActivate(instructor: Instructor) {
    setBusy(instructor.instructorId);
    setMsg("");
    try {
      const res = await fetch("/api/admin/instructors", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instructorId: instructor.instructorId,
          status: "active",
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setMsg(`✅ ${instructor.fullName} እንደገና ንቁ ሆኗል.`);
        await load();
      } else {
        setMsg(`❌ ${data.error || "Failed"}`);
      }
    } finally {
      setBusy(null);
    }
  }

  function openEdit(instructor: Instructor) {
    setSelected(instructor);
    setEditPct(instructor.revenueSharePercent || 50);
    setEditMode(
      instructor.revenueShareMode === "internal"
        ? "internal"
        : "independent_50_50"
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-10 space-y-6">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-br from-orange-600 via-orange-500 to-amber-500 text-white p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16" />
        <div className="relative">
          <p className="text-[11px] font-bold text-orange-100 uppercase tracking-wider">
            Admin Control Center
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            👨‍🏫 የአሰልጣኞች አስተዳደር
          </h1>
          <p className="text-sm text-orange-50 mt-1">
            ፈቃድ መስጠት · % ማስተካከል · ፈቃድ ማንሳት · መሰረዝ · ገቢ መከታተል
          </p>
        </div>
      </div>

      {msg && (
        <div className="p-3.5 rounded-xl bg-slate-900 text-white text-xs font-bold">
          {msg}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-bold text-slate-500 uppercase">ጠቅላላ</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">
            {stats.total}
          </p>
        </div>
        <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-4">
          <p className="text-[11px] font-bold text-emerald-700 uppercase">
            ✅ ንቁ
          </p>
          <p className="text-2xl font-extrabold text-emerald-900 mt-1">
            {stats.active}
          </p>
        </div>
        <div className="bg-amber-50 rounded-2xl border border-amber-200 p-4">
          <p className="text-[11px] font-bold text-amber-700 uppercase">
            ⏳ በመጠባበቅ
          </p>
          <p className="text-2xl font-extrabold text-amber-900 mt-1">
            {stats.pending}
          </p>
        </div>
        <div className="bg-blue-50 rounded-2xl border border-blue-200 p-4">
          <p className="text-[11px] font-bold text-blue-700 uppercase">
            💰 ጠቅላላ ገቢ
          </p>
          <p className="text-2xl font-extrabold text-blue-900 mt-1">
            {stats.totalEarned.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Search + Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="🔍 በስም፣ ኢሜይል፣ ስልክ ወይም ሙያ ፈልግ..."
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
        />
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", "ሁሉም"],
              ["active", "✅ ንቁ"],
              ["pending", "⏳ በመጠባበቅ"],
              ["revoked", "🚫 ፈቃድ የተነሳ"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                filter === key
                  ? "bg-orange-500 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          በመጫን ላይ...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
          <p className="text-4xl mb-2">📭</p>
          <p className="text-sm text-slate-500">ምንም አሰልጣኝ አልተገኘም</p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          {filtered.map((i) => {
            const available = Math.max(
              0,
              i.balanceEarned - i.balanceWithdrawn - i.pendingWithdrawalAmount
            );
            const isBusy = busy === i.instructorId;
            return (
              <div
                key={i.instructorId}
                className="bg-white rounded-2xl border border-slate-200 p-5 hover:shadow-md transition space-y-3"
              >
                <div className="flex items-start gap-3">
                  {i.photoUrl ? (
                    <img
                      src={i.photoUrl}
                      alt={i.fullName}
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-slate-200"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center text-white text-xl font-extrabold">
                      {(i.fullName || "I")[0]}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-slate-900 text-sm">
                        {i.fullName}
                      </h3>
                      <StatusBadge status={i.status} />
                    </div>
                    <p className="text-xs text-slate-500 truncate">{i.email}</p>
                    <p className="text-xs text-slate-500">
                      {i.phone} · {i.specialization || "—"}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100">
                    <p className="text-[10px] text-emerald-700 font-bold">
                      💰 ያለ
                    </p>
                    <p className="font-extrabold text-emerald-900">
                      {available.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-2 rounded-lg bg-blue-50 border border-blue-100">
                    <p className="text-[10px] text-blue-700 font-bold">
                      📈 ጠቅላላ
                    </p>
                    <p className="font-extrabold text-blue-900">
                      {i.balanceEarned.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-2 rounded-lg bg-orange-50 border border-orange-100">
                    <p className="text-[10px] text-orange-700 font-bold">
                      % ድርሻ
                    </p>
                    <p className="font-extrabold text-orange-900">
                      {i.revenueShareMode === "internal"
                        ? "Internal"
                        : `${i.revenueSharePercent}%`}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => openEdit(i)}
                    disabled={isBusy}
                    className="px-3 py-1.5 rounded-lg bg-orange-100 text-orange-800 text-xs font-bold hover:bg-orange-200 disabled:opacity-50"
                  >
                    ⚙️ % ቀይር
                  </button>
                  {i.status !== "active" && (
                    <button
                      type="button"
                      onClick={() => handleActivate(i)}
                      disabled={isBusy}
                      className="px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold hover:bg-emerald-200 disabled:opacity-50"
                    >
                      ✅ አንቃ
                    </button>
                  )}
                  {i.status !== "revoked" && (
                    <button
                      type="button"
                      onClick={() => handleRevoke(i)}
                      disabled={isBusy}
                      className="px-3 py-1.5 rounded-lg bg-amber-100 text-amber-800 text-xs font-bold hover:bg-amber-200 disabled:opacity-50"
                    >
                      🚫 ፈቃድ አንሳ
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(i)}
                    disabled={isBusy}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 disabled:opacity-50"
                  >
                    🗑️ ሰርዝ
                  </button>
                  <Link
                    href={`/admin/courses?tab=instructors`}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 ml-auto"
                  >
                    📚 ኮርሶች →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => !busy && setSelected(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-slate-900">
                ⚙️ {selected.fullName}
              </h3>
              <button
                type="button"
                onClick={() => !busy && setSelected(null)}
                className="text-slate-400 text-xl"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  የገቢ ድርሻ ዓይነት
                </label>
                <select
                  value={editMode}
                  onChange={(e) =>
                    setEditMode(e.target.value as "internal" | "independent_50_50")
                  }
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                >
                  <option value="internal">የተቋም አሰልጣኝ (Internal)</option>
                  <option value="independent_50_50">
                    50/50 የገቢ ድርሻ (Independent)
                  </option>
                </select>
              </div>

              {editMode === "independent_50_50" && (
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    የ % መጠን: <strong>{editPct}%</strong>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={editPct}
                    onChange={(e) => setEditPct(Number(e.target.value))}
                    className="w-full"
                  />
                  <div className="flex gap-1 mt-1">
                    {[30, 40, 50, 60, 70].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setEditPct(p)}
                        className={`flex-1 py-1 rounded text-xs font-bold ${
                          editPct === p
                            ? "bg-orange-500 text-white"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {p}%
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-3 rounded-xl bg-slate-50 text-xs">
                <p className="text-slate-600">
                  💡 ተማሪ ከከፈለ በኋላ የአሰልጣኙ ድርሻ <strong>{editPct}%</strong>{" "}
                  ይሆናል።
                </p>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={handleSavePercent}
                disabled={busy === selected.instructorId}
                className="flex-1 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm disabled:opacity-50"
              >
                {busy === selected.instructorId ? "⏳ Saving..." : "💾 አስቀምጥ"}
              </button>
              <button
                type="button"
                onClick={() => setSelected(null)}
                disabled={busy === selected.instructorId}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-bold hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  const map: Record<string, string> = {
    active: "bg-emerald-100 text-emerald-700",
    pending: "bg-amber-100 text-amber-700",
    revoked: "bg-rose-100 text-rose-700",
    blocked: "bg-rose-100 text-rose-700",
  };
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
        map[s] || "bg-slate-100 text-slate-700"
      }`}
    >
      {status}
    </span>
  );
}
