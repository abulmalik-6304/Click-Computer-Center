// src/app/admin/withdrawals/page.tsx
"use client";

import { useEffect, useState } from "react";
import PublicNav from "@/components/public/PublicNav";
import PublicFooter from "@/components/public/PublicFooter";

interface Withdrawal {
  withdrawalId: string;
  instructorId: string;
  instructorName: string;
  amount: number;
  status: string;
  adminNote: string;
  requestedAt: string;
  processedAt: string;
  receiptUrl: string;
  receiptNumber: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
}

export default function WithdrawalsPage() {
  const [data, setData] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");
  const [selected, setSelected] = useState<Withdrawal | null>(null);
  const [receiptNumber, setReceiptNumber] = useState("");
  const [receiptUrl, setReceiptUrl] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [processing, setProcessing] = useState(false);
  const [msg, setMsg] = useState("");

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/withdrawals", {
        cache: "no-store",
      });
      const d = await res.json();
      if (Array.isArray(d.data)) setData(d.data);
    } catch {}
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAction(action: "approve" | "reject") {
    if (!selected) return;
    setProcessing(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/withdrawals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          withdrawalId: selected.withdrawalId,
          action,
          receiptNumber,
          receiptUrl,
          adminNote,
        }),
      });
      const d = await res.json();
      if (d.ok) {
        setMsg(
          action === "approve"
            ? "✅ ጥያቄው ጸድቋል!"
            : "✅ ጥያቄው ተመልሷል!"
        );
        setSelected(null);
        await load();
      } else {
        setMsg(`❌ ${d.error || "ስህተት"}`);
      }
    } catch (e: any) {
      setMsg(`❌ ${e.message}`);
    } finally {
      setProcessing(false);
    }
  }

  const filtered =
    filter === "all" ? data : data.filter((d) => d.status === filter);

  const stats = {
    pending: data.filter((d) => d.status === "pending").length,
    approved: data.filter((d) => d.status === "approved").length,
    rejected: data.filter((d) => d.status === "rejected").length,
  };

  return (
    <>
      <PublicNav />
      <main className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Header */}
          <div className="rounded-2xl bg-gradient-to-r from-blue-900 to-sky-700 text-white p-6 shadow-lg">
            <p className="text-[11px] font-bold uppercase tracking-wider text-sky-200">
              Admin · Finance
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
              💸 የአሰልጣኝ ገቢ ማውጣት
            </h1>
            <p className="text-sm text-sky-100 mt-1">
              የ 50/50 አሰልጣኞች የማውጣት ጥያቄዎች — ያጽድቁ ወይም ይመልሱ
            </p>
          </div>

          {msg && (
            <div className="p-3.5 rounded-xl bg-slate-900 text-white text-xs font-semibold">
              {msg}
            </div>
          )}

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500 font-semibold">
                ⏳ በመጠባበቅ ላይ
              </p>
              <p className="text-2xl font-extrabold text-amber-600 mt-1">
                {stats.pending}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500 font-semibold">
                ✅ የጸደቁ
              </p>
              <p className="text-2xl font-extrabold text-emerald-600 mt-1">
                {stats.approved}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500 font-semibold">
                ❌ የተመለሱ
              </p>
              <p className="text-2xl font-extrabold text-rose-600 mt-1">
                {stats.rejected}
              </p>
            </div>
          </div>

          {/* Filter */}
          <div className="flex flex-wrap gap-2">
            {(["all", "pending", "approved", "rejected"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
                  filter === f
                    ? "bg-blue-600 text-white"
                    : "bg-white text-slate-600 border border-slate-200"
                }`}
              >
                {f === "all" && "ሁሉም"}
                {f === "pending" && "⏳ በመጠባበቅ"}
                {f === "approved" && "✅ የጸደቁ"}
                {f === "rejected" && "❌ የተመለሱ"}
              </button>
            ))}
          </div>

          {/* List */}
          {loading ? (
            <div className="bg-white rounded-2xl border p-8 text-center text-sm text-slate-500">
              በመጫን ላይ...
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border p-8 text-center">
              <p className="text-4xl mb-2">📭</p>
              <p className="text-sm text-slate-500">
                ምንም ጥያቄ የለም
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((w) => (
                <div
                  key={w.withdrawalId}
                  className="bg-white rounded-2xl border border-slate-200 p-5 hover:shadow-md transition"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-[11px] text-slate-400">
                          {w.withdrawalId}
                        </span>
                        <StatusBadge status={w.status} />
                      </div>
                      <p className="font-bold text-slate-900">
                        {w.instructorName}
                      </p>
                      <p className="text-xs text-slate-500">
                        🏦 {w.bankName} · {w.accountName} · {w.accountNumber}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-1">
                        📅 {w.requestedAt?.slice(0, 16).replace("T", " ")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-extrabold text-emerald-600">
                        {w.amount.toLocaleString()} ETB
                      </p>
                      {w.status === "pending" && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelected(w);
                            setReceiptNumber("");
                            setReceiptUrl("");
                            setAdminNote("");
                          }}
                          className="mt-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
                        >
                          አስተዳድር →
                        </button>
                      )}
                      {w.status === "approved" && w.receiptNumber && (
                        <p className="text-[11px] text-slate-500 mt-1">
                          🧾 #{w.receiptNumber}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => !processing && setSelected(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-slate-900">
                💸 {selected.instructorName}
              </h3>
              <button
                type="button"
                onClick={() => !processing && setSelected(null)}
                className="text-slate-400 text-xl"
              >
                ✕
              </button>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <p className="text-xs text-emerald-700 font-semibold">
                የሚወጣ መጠን
              </p>
              <p className="text-3xl font-extrabold text-emerald-900 mt-1">
                {selected.amount.toLocaleString()} ETB
              </p>
            </div>

            <div className="space-y-1 text-xs text-slate-700">
              <p>
                🏦 <strong>ባንክ:</strong> {selected.bankName}
              </p>
              <p>
                👤 <strong>Account Name:</strong> {selected.accountName}
              </p>
              <p>
                🔢 <strong>Account Number:</strong>{" "}
                {selected.accountNumber}
              </p>
            </div>

            <div className="space-y-3 pt-2 border-t">
              <p className="font-bold text-slate-900 text-sm">
                📝 ደረሰኝ እና ማስታወሻ
              </p>
              <input
                type="text"
                placeholder="የደረሰኝ ቁጥር (Receipt #)"
                value={receiptNumber}
                onChange={(e) => setReceiptNumber(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="የደረሰኝ ፎቶ URL (Receipt URL)"
                value={receiptUrl}
                onChange={(e) => setReceiptUrl(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                placeholder="ማስታወሻ (Admin Note)"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                disabled={processing}
                onClick={() => handleAction("approve")}
                className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm disabled:opacity-50"
              >
                {processing ? "በማስተካከል ላይ..." : "✅ አጽድቅ"}
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={() => handleAction("reject")}
                className="px-4 py-3 rounded-xl bg-rose-100 text-rose-700 hover:bg-rose-200 font-bold text-sm disabled:opacity-50"
              >
                ❌ መልስ
              </button>
            </div>
          </div>
        </div>
      )}

      <PublicFooter />
    </>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending: "bg-amber-100 text-amber-700",
    approved: "bg-emerald-100 text-emerald-700",
    rejected: "bg-rose-100 text-rose-700",
  };
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
        map[status] || "bg-slate-100 text-slate-700"
      }`}
    >
      {status}
    </span>
  );
}
