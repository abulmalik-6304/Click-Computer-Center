// src/app/admin/dashboard/DashboardClient.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import TrendCard from "@/components/admin/dashboard/TrendCard";
import MiniSparkline from "@/components/admin/dashboard/MiniSparkline";
import ActivityFeed from "@/components/admin/dashboard/ActivityFeed";
import QuickActions from "@/components/admin/dashboard/QuickActions";
import LiveClock from "@/components/admin/dashboard/LiveClock";
import OnlineStaff from "@/components/admin/dashboard/OnlineStaff";
import ClientActivityAdminCard from "@/components/admin/ClientActivityAdminCard";

const REFRESH_MS = 30_000;

interface TrainingStats {
  courses: { total: number; active: number };
  instructors: { total: number; active: number; pending: number };
  students: { total: number; approved: number; pending: number };
  enrollments: { total: number; approved: number; pending: number; completed: number };
  recentEnrollments: {
    enrollmentId: string;
    studentName: string;
    courseTitle: string;
    enrollmentStatus: string;
    enrolledDate: string;
  }[];
}

interface LiveData {
  ts: number;
  today: {
    sales: number;
    cost: number;
    expenses: number;
    profit: number;
    transactions: number;
  };
  yesterday: {
    sales: number;
    cost: number;
    expenses: number;
    profit: number;
  };
  deltas: {
    sales: number;
    cost: number;
    expenses: number;
    profit: number;
  };
  trend7d: { date: string; revenue: number; profit: number }[];
  lowStock: { id: string; name: string; code: string; stock: number }[];
  inventoryStats: {
    total: number;
    lowStock: number;
    outOfStock: number;
    totalValue: number;
  };
  recentSales: {
    id: string;
    invoiceNo: string;
    date: string;
    customer: string;
    staff: string;
    amount: number;
  }[];
  recentAnnouncements: { id: string; title: string; date: string }[];
  trainingStats?: TrainingStats | null; // ✅ አዲስ
}

export default function DashboardClient({ initialData }: { initialData: LiveData }) {
  const [data, setData] = useState<LiveData>(initialData);
  const [loading, setLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [error, setError] = useState("");

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/dashboard/live", { cache: "no-store" });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Failed");
        return;
      }
      setData(d);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!autoRefresh) return;
    const t = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(t);
  }, [autoRefresh]);

  const { today, deltas, trainingStats } = data;

  return (
    <div className="p-4 sm:p-6 lg:p-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Dashboard</h1>
          <LiveClock lastUpdate={data.ts} />
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="accent-emerald-600"
            />
            Auto-refresh
          </label>
          <button
            onClick={refresh}
            disabled={loading}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg disabled:opacity-50"
          >
            {loading ? "Refreshing…" : "🔄 Refresh"}
          </button>
          <Link
            href="/admin/sales"
            className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-lg"
          >
            + New Sale
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          ⚠️ {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <TrendCard
          label="Today's Sales"
          value={today.sales}
          delta={deltas.sales}
          icon="💰"
          color="emerald"
          sub={`${today.transactions} transactions`}
        />
        <TrendCard
          label="Today's Cost"
          value={today.cost}
          delta={deltas.cost}
          icon="📦"
          color="slate"
          sub="Cost of goods sold"
          invertDelta
        />
        <TrendCard
          label="Today's Expenses"
          value={today.expenses}
          delta={deltas.expenses}
          icon="📉"
          color="orange"
          sub="Operating expenses"
          invertDelta
        />
        <TrendCard
          label="Net Profit"
          value={today.profit}
          delta={deltas.profit}
          icon={today.profit >= 0 ? "📈" : "📉"}
          color={today.profit >= 0 ? "emerald" : "red"}
          sub={today.profit >= 0 ? "Positive" : "Loss"}
        />
      </div>

      {/* ✅ Training Stats — አዲስ */}
      {trainingStats && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-slate-900">🎓 Training Overview</h2>
            <Link
              href="/admin/courses"
              className="text-xs font-bold text-orange-600 hover:underline"
            >
              Manage Courses →
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <TrainingStatCard
              icon="📚"
              label="Courses"
              value={trainingStats.courses.total}
              sub={`${trainingStats.courses.active} active`}
              color="blue"
              href="/admin/courses"
            />
            <TrainingStatCard
              icon="👨‍🏫"
              label="Instructors"
              value={trainingStats.instructors.total}
              sub={`${trainingStats.instructors.active} active · ${trainingStats.instructors.pending} pending`}
              color="orange"
              href="/admin/courses?tab=instructors"
            />
            <TrainingStatCard
              icon="🎓"
              label="Students"
              value={trainingStats.students.total}
              sub={`${trainingStats.students.approved} approved`}
              color="emerald"
              href="/admin/courses?tab=students"
            />
            <TrainingStatCard
              icon="📝"
              label="Enrollments"
              value={trainingStats.enrollments.total}
              sub={`${trainingStats.enrollments.pending} pending`}
              color="purple"
              href="/admin/courses?tab=students"
            />
          </div>
        </div>
      )}

      {/* Inventory Stats */}
      {data.inventoryStats && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <InvStat
            label="Total Items"
            value={data.inventoryStats.total}
            icon="📦"
            color="slate"
            href="/admin/inventory"
          />
          <InvStat
            label="Low Stock"
            value={data.inventoryStats.lowStock}
            icon="🟡"
            color="orange"
            href="/admin/inventory?filter=low"
          />
          <InvStat
            label="Out of Stock"
            value={data.inventoryStats.outOfStock}
            icon="🔴"
            color="red"
            href="/admin/inventory?filter=out"
          />
          <InvStat
            label="Inventory Value"
            value={`${data.inventoryStats.totalValue.toLocaleString()} ETB`}
            icon="💰"
            color="emerald"
            href="/admin/inventory"
          />
        </div>
      )}

      {/* Quick Actions */}
      <QuickActions />

      {/* 7-day trend */}
      <MiniSparkline data={data.trend7d} title="📈 7-Day Revenue & Profit" />

      {/* Recent Enrollments — ✅ አዲስ */}
      {trainingStats && trainingStats.recentEnrollments.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-slate-900">🕐 Recent Enrollments</h2>
            <Link
              href="/admin/courses?tab=students"
              className="text-xs font-medium text-orange-600 hover:text-orange-700"
            >
              View all →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {trainingStats.recentEnrollments.map((e) => (
              <div
                key={e.enrollmentId}
                className="p-4 hover:bg-slate-50 transition flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {e.studentName || "Student"}
                  </p>
                  <p className="text-xs text-slate-500">{e.courseTitle}</p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      ["approved", "enrolled", "active"].includes(
                        e.enrollmentStatus
                      )
                        ? "bg-emerald-100 text-emerald-700"
                        : e.enrollmentStatus === "pending"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {e.enrollmentStatus}
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {e.enrolledDate}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Activity + Online Staff + Low Stock */}
      <div className="grid lg:grid-cols-3 gap-6">
        <ActivityFeed
          recentSales={data.recentSales}
          recentAnnouncements={data.recentAnnouncements}
        />
        <OnlineStaff />
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-slate-900">⚠️ Low Stock</h2>
            <Link
              href="/admin/inventory"
              className="text-xs font-medium text-orange-600 hover:text-orange-700"
            >
              Manage →
            </Link>
          </div>
          {data.lowStock.length === 0 ? (
            <p className="p-6 text-sm text-emerald-600 text-center">
              ✅ All items are well-stocked
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.lowStock.map((i) => (
                <div
                  key={i.id}
                  className="p-4 hover:bg-slate-50 transition flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{i.name}</p>
                    <p className="text-xs text-slate-500">{i.code}</p>
                  </div>
                  <span className="px-2.5 py-1 bg-red-50 text-red-700 rounded-full text-xs font-semibold">
                    {i.stock} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ClientActivityAdminCard />
    </div>
  );
}

// ─── Inventory Stat Card ───
function InvStat({
  label,
  value,
  icon,
  color,
  href,
}: {
  label: string;
  value: any;
  icon: string;
  color: string;
  href: string;
}) {
  const cls =
    {
      slate: "text-slate-700 bg-slate-50",
      orange: "text-orange-700 bg-orange-50",
      red: "text-red-700 bg-red-50",
      emerald: "text-emerald-700 bg-emerald-50",
    }[color] ?? "text-slate-700 bg-slate-50";

  return (
    <Link
      href={href}
      className={`${cls} p-4 rounded-2xl border border-slate-200 hover:shadow-md transition flex items-start justify-between`}
    >
      <div>
        <p className="text-xs font-medium opacity-75">{label}</p>
        <p className="mt-1 text-xl font-bold">{value}</p>
      </div>
      <span className="text-2xl">{icon}</span>
    </Link>
  );
}

// ✅ አዲስ: Training Stat Card
function TrainingStatCard({
  icon,
  label,
  value,
  sub,
  color,
  href,
}: {
  icon: string;
  label: string;
  value: number;
  sub: string;
  color: string;
  href: string;
}) {
  const cls = {
    blue: "from-blue-500 to-sky-600",
    orange: "from-orange-500 to-amber-500",
    emerald: "from-emerald-500 to-teal-600",
    purple: "from-purple-500 to-fuchsia-600",
  }[color] ?? "from-slate-500 to-slate-700";

  return (
    <Link
      href={href}
      className={`bg-gradient-to-br ${cls} text-white p-4 rounded-2xl hover:shadow-lg transition block`}
    >
      <div className="flex items-start justify-between">
        <span className="text-3xl">{icon}</span>
        <span className="text-[10px] uppercase font-bold opacity-80">{label}</span>
      </div>
      <p className="text-2xl font-extrabold mt-2">{value}</p>
      <p className="text-[11px] opacity-90 mt-0.5">{sub}</p>
    </Link>
  );
}
