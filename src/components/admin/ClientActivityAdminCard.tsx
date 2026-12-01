// src/components/admin/ClientActivityAdminCard.tsx
"use client";

import { useEffect, useState } from "react";

export default function ClientActivityAdminCard() {
  const [subTab, setSubTab] = useState<"enrollments" | "orders" | "clients">("enrollments");
  const [loading, setLoading] = useState(true);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [digitalOrders, setDigitalOrders] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/client-activity", { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        setEnrollments(Array.isArray(data.enrollments) ? data.enrollments : []);
        setDigitalOrders(Array.isArray(data.digitalOrders) ? data.digitalOrders : []);
        setCustomers(Array.isArray(data.customers) ? data.customers : []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleUpdateEnrollment(
    id: string,
    patch: { paymentStatus?: string; status?: string; feePaid?: number }
  ) {
    setSavingId(id);
    try {
      const res = await fetch("/api/admin/client-activity", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      if (res.ok) {
        await loadData();
      }
    } finally {
      setSavingId(null);
    }
  }

  const totalFeesCollected = enrollments
    .filter((e) => String(e.paymentStatus).toLowerCase() === "paid")
    .reduce((sum, e) => sum + (Number(e.feePaid) || 0), 0);

  const q = search.trim().toLowerCase();

  const filteredEnrollments = enrollments.filter(
    (e) =>
      !q ||
      String(e.studentName || "").toLowerCase().includes(q) ||
      String(e.email || "").toLowerCase().includes(q) ||
      String(e.phone || "").toLowerCase().includes(q) ||
      String(e.courseName || "").toLowerCase().includes(q)
  );

  const filteredOrders = digitalOrders.filter(
    (o) =>
      !q ||
      String(o.customerName || "").toLowerCase().includes(q) ||
      String(o.customerEmail || "").toLowerCase().includes(q) ||
      String(o.productTitle || "").toLowerCase().includes(q) ||
      String(o.id || "").toLowerCase().includes(q)
  );

  const filteredCustomers = customers.filter(
    (c) =>
      !q ||
      String(c.fullName || "").toLowerCase().includes(q) ||
      String(c.email || "").toLowerCase().includes(q) ||
      String(c.phone || "").toLowerCase().includes(q)
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
      {/* Top Header & KPIs */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <span>🎓</span>
            <span>Students, Enrollments & Client Activity · የተማሪዎችና የክሊያንቶች ክትትል</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            ተማሪዎች ምን እንደተመዘገቡ፣ ምን ያህል እንደከፈሉ፣ የዲጂታል ትዕዛዞችን እና የክሊያንት ፕሮፋይሎችን እዚህ ይከታተሉ።
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
            <span className="text-emerald-700 font-semibold">Paid Course Fees: </span>
            <span className="font-extrabold text-emerald-900">
              {totalFeesCollected.toLocaleString()} ETB
            </span>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-bold text-slate-700"
          >
            ↻ Refresh
          </button>
        </div>
      </div>

      {/* Sub-tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab("enrollments")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              subTab === "enrollments"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            🎓 Course Enrollments ({enrollments.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("orders")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              subTab === "orders"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            📦 Digital Orders ({digitalOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("clients")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              subTab === "clients"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            👤 Registered Clients ({customers.length})
          </button>
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, phone, course..."
          className="w-full sm:w-64 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
        />
      </div>

      {loading ? (
        <p className="text-sm text-slate-500 py-8 text-center">በመጫን ላይ...</p>
      ) : subTab === "enrollments" ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 px-3 font-bold">Student / Client</th>
                <th className="py-2.5 px-3 font-bold">Course Enrolled</th>
                <th className="py-2.5 px-3 font-bold">Amount Paid</th>
                <th className="py-2.5 px-3 font-bold">Payment Status</th>
                <th className="py-2.5 px-3 font-bold">Enrollment Status</th>
                <th className="py-2.5 px-3 font-bold">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEnrollments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No course enrollments found.
                  </td>
                </tr>
              ) : (
                filteredEnrollments.map((enr) => {
                  const isPaid = String(enr.paymentStatus).toLowerCase() === "paid";
                  return (
                    <tr key={enr.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3">
                        <p className="font-bold text-slate-900">
                          {enr.studentName || enr.email || enr.phone || "Student"}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {enr.email} {enr.phone ? `· ${enr.phone}` : ""}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-bold text-slate-800">{enr.courseName || "—"}</p>
                        {enr.schedule && (
                          <p className="text-[11px] text-slate-500">{enr.schedule}</p>
                        )}
                      </td>
                      <td className="py-3 px-3 font-extrabold text-slate-900">
                        {Number(enr.feePaid || 0).toLocaleString()} ETB
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            isPaid
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          {enr.paymentStatus || "Pending"}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-700">
                        {enr.status || "Enrolled"}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          {!isPaid && (
                            <button
                              type="button"
                              disabled={savingId === enr.id}
                              onClick={() =>
                                handleUpdateEnrollment(enr.id, {
                                  paymentStatus: "Paid",
                                  status: "Enrolled",
                                })
                              }
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-[11px]"
                            >
                              ✓ Mark Paid
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={savingId === enr.id}
                            onClick={() =>
                              handleUpdateEnrollment(enr.id, { status: "Completed" })
                            }
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-bold text-[11px]"
                          >
                            Complete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : subTab === "orders" ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 px-3 font-bold">Order ID</th>
                <th className="py-2.5 px-3 font-bold">Client</th>
                <th className="py-2.5 px-3 font-bold">Product</th>
                <th className="py-2.5 px-3 font-bold">Amount</th>
                <th className="py-2.5 px-3 font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    No digital orders found.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3 font-bold text-slate-800">{ord.id}</td>
                    <td className="py-3 px-3">
                      <p className="font-bold text-slate-900">{ord.customerName || "—"}</p>
                      <p className="text-[11px] text-slate-500">
                        {ord.customerEmail} {ord.customerPhone ? `· ${ord.customerPhone}` : ""}
                      </p>
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-800">
                      {ord.productTitle || "—"}
                    </td>
                    <td className="py-3 px-3 font-extrabold text-slate-900">
                      {Number(ord.amount || 0).toLocaleString()} ETB
                    </td>
                    <td className="py-3 px-3 font-bold uppercase text-[11px] text-slate-700">
                      {ord.status}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 px-3 font-bold">Client Name</th>
                <th className="py-2.5 px-3 font-bold">Email & Phone</th>
                <th className="py-2.5 px-3 font-bold">City</th>
                <th className="py-2.5 px-3 font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-400">
                    No registered clients found.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3 font-bold text-slate-900">
                      {c.fullName || "—"}
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      {c.email} {c.phone ? `· ${c.phone}` : ""}
                    </td>
                    <td className="py-3 px-3 text-slate-600">{c.city || "—"}</td>
                    <td className="py-3 px-3 font-bold text-emerald-700">{c.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
