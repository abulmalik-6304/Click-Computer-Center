// src/components/courses/InstructorEarnings.tsx
"use client";

import { useEffect, useState } from "react";

export default function InstructorEarnings() {
  const [data, setData] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState("");

  async function load() {
    setLoading(true);
    try {
      const [profRes, histRes] = await Promise.all([
        fetch("/api/client/account", { cache: "no-store" }),
        fetch("/api/courses/withdrawals", { cache: "no-store" }),
      ]);
      const profData = await profRes.json();
      if (profData?.instructor) {
        setData(profData.instructor);
      }
      const histData = await histRes.json();
      if (Array.isArray(histData.data)) {
        setHistory(histData.data);
      }
    } catch {}
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleWithdraw(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setMsg("");
    try {
      const res = await fetch("/api/courses/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(amount) }),
      });
      const d = await res.json();
      if (d.ok) {
        setMsg(`✅ የ ${d.amount.toLocaleString()} ETB ጥያቄ ተልኳል!`);
        setAmount("");
        await load();
      } else {
        setMsg(`❌ ${d.error || "ስህተት"}`);
      }
    } catch (e: any) {
      setMsg(`❌ ${e.message}`);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-500">
        በመጫን ላይ...
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const earned = Number(data.balanceEarned || 0);
  const withdrawn = Number(data.balanceWithdrawn || 0);
  const pending = Number(data.pendingWithdrawal || 0);
  const available = Math.max(0, earned - withdrawn - pending);

  return (
    <div className="space-y-4">
      {/* Balance Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-2xl p-4">
          <p className="text-[11px] font-bold uppercase opacity-90">
            💰 ያለ ገቢ
          </p>
          <p className="text-2xl font-extrabold mt-1">
            {available.toLocaleString()}
          </p>
          <p className="text-[10px] opacity-80">ETB</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-bold text-slate-500 uppercase">
            📈 ጠቅላላ የተገኘ
          </p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">
            {earned.toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-500">ETB</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-bold text-slate-500 uppercase">
            ✅ የተከፈለ
          </p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">
            {withdrawn.toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-500">ETB</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-bold text-slate-500 uppercase">
            ⏳ በመጠባበቅ
          </p>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">
            {pending.toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-500">ETB</p>
        </div>
      </div>

      {/* Withdrawal Form */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <h3 className="font-bold text-slate-900 text-sm mb-3">
          💸 ገቢ ማውጣት
        </h3>
        <form onSubmit={handleWithdraw} className="flex flex-wrap gap-2">
          <input
            type="number"
            min={1}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="መጠን (ETB)"
            className="flex-1 min-w-[200px] border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={submitting || available <= 0}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm disabled:opacity-50"
          >
            {submitting ? "በመላክ ላይ..." : "ጠይቅ"}
          </button>
        </form>
        {msg && (
          <p className="mt-2 text-xs font-semibold text-slate-700">{msg}</p>
        )}
        <p className="text-[11px] text-slate-500 mt-2">
          💡 ገቢ ማውጣት የሚችሉት ስልጠናውን ሙሉ በሙሉ ካጠናቀቁ ብቻ ነው።
        </p>
      </div>

      {/* History */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <h3 className="font-bold text-slate-900 text-sm mb-3">
          📜 የማውጣት ታሪክ ({history.length})
        </h3>
        {history.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            እስካሁን ጥያቄ አላደረጉም
          </p>
        ) : (
          <div className="space-y-2">
            {history.map((h) => (
              <div
                key={h.withdrawalId}
                className="flex items-center justify-between p-3 rounded-xl border border-slate-100 text-xs"
              >
                <div>
                  <p className="font-bold text-slate-900">
                    {Number(h.amount).toLocaleString()} ETB
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {h.requestedAt?.slice(0, 10)}
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                    h.status === "pending"
                      ? "bg-amber-100 text-amber-700"
                      : h.status === "approved"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-rose-100 text-rose-700"
                  }`}
                >
                  {h.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
