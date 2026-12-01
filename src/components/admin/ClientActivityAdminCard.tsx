// src/components/admin/ClientActivityAdminCard.tsx
"use client";

import { useEffect, useMemo, useState } from "react";

interface ClientRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  avatarUrl: string;
  about: string;
  status: string;
  emailVerified: string;
  hasPassword: boolean;
  passwordPreview: string;
  activeOtp: string;
  createdAt: string;
  lastLogin: string;
}

export default function ClientActivityAdminCard() {
  const [loading, setLoading] = useState(true);
  const [customers, setCustomers] = useState<ClientRecord[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [digitalOrders, setDigitalOrders] = useState<any[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string>("");

  async function loadData(preserveSelection = true) {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/client-activity", { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        const custList: ClientRecord[] = Array.isArray(data.customers) ? data.customers : [];
        setCustomers(custList);
        setEnrollments(Array.isArray(data.enrollments) ? data.enrollments : []);
        setDigitalOrders(Array.isArray(data.digitalOrders) ? data.digitalOrders : []);

        if (!preserveSelection || !custList.some((c) => c.id === selectedClientId)) {
          setSelectedClientId(custList[0]?.id || "");
        }
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData(false);
  }, []);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const selectedClient = useMemo(
    () => customers.find((c) => c.id === selectedClientId) || null,
    [customers, selectedClientId]
  );

  // Match client's enrollments & digital orders by email or phone
  const clientEnrollments = useMemo(() => {
    if (!selectedClient) return [];
    const em = selectedClient.email.trim().toLowerCase();
    const ph = selectedClient.phone.replace(/\s+/g, "");
    return enrollments.filter(
      (e) =>
        (em && String(e.email || "").trim().toLowerCase() === em) ||
        (ph && String(e.phone || "").replace(/\s+/g, "") === ph)
    );
  }, [selectedClient, enrollments]);

  const clientOrders = useMemo(() => {
    if (!selectedClient) return [];
    const em = selectedClient.email.trim().toLowerCase();
    const ph = selectedClient.phone.replace(/\s+/g, "");
    return digitalOrders.filter(
      (o) =>
        (em && String(o.customerEmail || "").trim().toLowerCase() === em) ||
        (ph && String(o.customerPhone || "").replace(/\s+/g, "") === ph)
    );
  }, [selectedClient, digitalOrders]);

  const clientTotalPaid = useMemo(() => {
    const coursePaid = clientEnrollments
      .filter((e) => String(e.paymentStatus).toLowerCase() === "paid")
      .reduce((sum, e) => sum + (Number(e.feePaid) || 0), 0);
    const ordersPaid = clientOrders
      .filter((o) =>
        ["approved", "paid", "completed"].includes(String(o.status).toLowerCase())
      )
      .reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
    return coursePaid + ordersPaid;
  }, [clientEnrollments, clientOrders]);

  async function handleSendOtp(client: ClientRecord) {
    setBusyId(client.id);
    setNotice("");
    try {
      const res = await fetch("/api/admin/client-activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_otp",
          customerId: client.id,
          email: client.email,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setNotice(`🔐 Reset OTP for ${client.fullName || client.email}: ${data.otp}`);
        await loadData(true);
      } else {
        setNotice(`❌ ${data.error || "Failed to send OTP"}`);
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleSuspend(client: ClientRecord) {
    const isSuspended = String(client.status).toLowerCase() === "suspended";
    const nextStatus = isSuspended ? "Active" : "Suspended";
    setBusyId(client.id);
    setNotice("");
    try {
      const res = await fetch("/api/admin/client-activity", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: "client",
          customerId: client.id,
          status: nextStatus,
        }),
      });
      if (res.ok) {
        setNotice(
          isSuspended
            ? `✅ ${client.fullName || client.email} account re-activated.`
            : `🚫 ${client.fullName || client.email} account suspended.`
        );
        await loadData(true);
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemoveClient(client: ClientRecord) {
    const confirmed = window.confirm(
      `Are you sure you want to permanently remove "${client.fullName || client.email}" from the system?`
    );
    if (!confirmed) return;

    setBusyId(client.id);
    setNotice("");
    try {
      const res = await fetch(
        `/api/admin/client-activity?customerId=${encodeURIComponent(
          client.id
        )}&email=${encodeURIComponent(client.email)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setNotice(`🗑️ Removed ${client.fullName || client.email} from the system.`);
        await loadData(false);
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkEnrollmentPaid(enrollmentId: string) {
    setBusyId(enrollmentId);
    setNotice("");
    try {
      const res = await fetch("/api/admin/client-activity", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: enrollmentId,
          paymentStatus: "Paid",
          status: "Enrolled",
        }),
      });
      if (res.ok) {
        setNotice("✅ Course payment marked as Paid.");
        await loadData(true);
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <span>👥</span>
            <span>Client Directory & Activity Inspector · የክሊያንቶች ዝርዝርና ሂስትሪ</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            የፈለከውን ክሊያንት ስም ስትነካ ሙሉ እንቅስቃሴውን፣ ክፍያውን፣ OTP እና የአካውንት ሁኔታውን ትቆጣጠራለህ።
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadData(true)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-bold text-slate-700 self-start sm:self-auto"
        >
          ↻ Refresh
        </button>
      </div>

      {notice && (
        <div className="rounded-xl bg-slate-900 text-white px-4 py-3 text-xs font-bold">
          {notice}
        </div>
      )}

      {/* Search Bar */}
      <div className="flex items-center justify-between gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search client by name, email, phone, or city..."
          className="w-full sm:w-80 rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
        />
        <span className="text-xs font-bold text-slate-500 shrink-0">
          Total Clients: {customers.length}
        </span>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500 py-10 text-center">በመጫን ላይ...</p>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Left Column: Clickable Client List by Name */}
          <div className="lg:col-span-4 border border-slate-200 rounded-2xl overflow-hidden bg-slate-50/50">
            <div className="px-4 py-3 bg-slate-100 border-b border-slate-200 text-xs font-extrabold text-slate-700">
              Clients ({filteredCustomers.length}) — Click a name to open
            </div>

            <div className="divide-y divide-slate-200 max-h-[560px] overflow-y-auto">
              {filteredCustomers.length === 0 ? (
                <p className="p-6 text-xs text-slate-400 text-center">
                  No matching clients found.
                </p>
              ) : (
                filteredCustomers.map((c) => {
                  const isSelected = c.id === selectedClient?.id;
                  const isSuspended = String(c.status).toLowerCase() === "suspended";
                  const cOrdersCount = digitalOrders.filter(
                    (o) =>
                      (c.email &&
                        String(o.customerEmail || "").trim().toLowerCase() ===
                          c.email.trim().toLowerCase()) ||
                      (c.phone &&
                        String(o.customerPhone || "").replace(/\s+/g, "") ===
                          c.phone.replace(/\s+/g, ""))
                  ).length;
                  const cCoursesCount = enrollments.filter(
                    (e) =>
                      (c.email &&
                        String(e.email || "").trim().toLowerCase() ===
                          c.email.trim().toLowerCase()) ||
                      (c.phone &&
                        String(e.phone || "").replace(/\s+/g, "") ===
                          c.phone.replace(/\s+/g, ""))
                  ).length;

                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedClientId(c.id)}
                      className={`w-full text-left p-3.5 transition flex items-center justify-between gap-3 ${
                        isSelected
                          ? "bg-sky-600 text-white"
                          : "bg-white hover:bg-sky-50/70 text-slate-900"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-xs shrink-0 overflow-hidden ${
                            isSelected
                              ? "bg-white/20 text-white"
                              : "bg-sky-100 text-sky-700"
                          }`}
                        >
                          {c.avatarUrl ? (
                            <img
                              src={c.avatarUrl}
                              alt={c.fullName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            (c.fullName || c.email || "U").charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold truncate flex items-center gap-1.5">
                            <span>{c.fullName || "Unnamed Client"}</span>
                            {isSuspended && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] bg-red-500 text-white">
                                Suspended
                              </span>
                            )}
                          </p>
                          <p
                            className={`text-[11px] truncate ${
                              isSelected ? "text-sky-100" : "text-slate-500"
                            }`}
                          >
                            {c.email || c.phone}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0 text-[10px] font-bold">
                        <p>{cOrdersCount} Orders</p>
                        <p>{cCoursesCount} Courses</p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Selected Client Full History & Controls */}
          <div className="lg:col-span-8 border border-slate-200 rounded-2xl p-4 sm:p-5 bg-white space-y-5">
            {!selectedClient ? (
              <p className="text-sm text-slate-400 py-12 text-center">
                Select a client from the list to inspect their full history.
              </p>
            ) : (
              <>
                {/* Client Profile + Security/OTP + Suspend/Remove Controls */}
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-extrabold text-slate-900">
                        {selectedClient.fullName || "Unnamed Client"}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          String(selectedClient.status).toLowerCase() === "suspended"
                            ? "bg-red-50 text-red-700 border-red-200"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}
                      >
                        {selectedClient.status || "Active"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      ✉️ {selectedClient.email || "—"} · 📞 {selectedClient.phone || "—"}
                    </p>
                    <p className="text-xs text-slate-500">
                      📍 {selectedClient.city || "—"}
                      {selectedClient.address ? ` (${selectedClient.address})` : ""} · ID:{" "}
                      <span className="font-mono">{selectedClient.id}</span>
                    </p>
                    <p className="text-xs text-slate-600 pt-1">
                      🔑 Sign-in Credential:{" "}
                      <strong className="font-mono">{selectedClient.passwordPreview}</strong>
                      {selectedClient.activeOtp && (
                        <span className="ml-2 px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-mono font-bold">
                          Active OTP: {selectedClient.activeOtp}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === selectedClient.id}
                      onClick={() => handleSendOtp(selectedClient)}
                      className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-bold transition"
                    >
                      🔐 Send Reset OTP
                    </button>

                    <button
                      type="button"
                      disabled={busyId === selectedClient.id}
                      onClick={() => handleToggleSuspend(selectedClient)}
                      className="px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 disabled:opacity-50 text-slate-800 text-xs font-bold transition"
                    >
                      {String(selectedClient.status).toLowerCase() === "suspended"
                        ? "✅ Re-activate"
                        : "🚫 Suspend"}
                    </button>

                    <button
                      type="button"
                      disabled={busyId === selectedClient.id}
                      onClick={() => handleRemoveClient(selectedClient)}
                      className="px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-bold transition"
                    >
                      🗑️ Remove
                    </button>
                  </div>
                </div>

                {/* Per-Client Summary */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[11px] text-slate-500 font-semibold">Total Paid</p>
                    <p className="text-base font-extrabold text-emerald-700 mt-0.5">
                      {clientTotalPaid.toLocaleString()} ETB
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[11px] text-slate-500 font-semibold">Courses Enrolled</p>
                    <p className="text-base font-extrabold text-slate-900 mt-0.5">
                      {clientEnrollments.length}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[11px] text-slate-500 font-semibold">Digital Orders</p>
                    <p className="text-base font-extrabold text-slate-900 mt-0.5">
                      {clientOrders.length}
                    </p>
                  </div>
                </div>

                {/* Client's Course Enrollments */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    🎓 Course Enrollments & Payments ({clientEnrollments.length})
                  </h4>
                  {clientEnrollments.length === 0 ? (
                    <p className="text-xs text-slate-400 bg-slate-50 rounded-xl p-3">
                      No course enrollments for this client.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {clientEnrollments.map((enr) => {
                        const isPaid = String(enr.paymentStatus).toLowerCase() === "paid";
                        return (
                          <div
                            key={enr.id}
                            className="p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <p className="font-bold text-slate-900">{enr.courseName}</p>
                              <p className="text-[11px] text-slate-500">
                                Status: {enr.status} · Paid:{" "}
                                <strong>{Number(enr.feePaid || 0).toLocaleString()} ETB</strong>
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                  isPaid
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : "bg-amber-50 text-amber-800 border-amber-200"
                                }`}
                              >
                                {enr.paymentStatus || "Pending"}
                              </span>
                              {!isPaid && (
                                <button
                                  type="button"
                                  disabled={busyId === enr.id}
                                  onClick={() => handleMarkEnrollmentPaid(enr.id)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px]"
                                >
                                  ✓ Mark Paid
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Client's Digital Orders History */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    📦 Digital Orders History ({clientOrders.length})
                  </h4>
                  {clientOrders.length === 0 ? (
                    <p className="text-xs text-slate-400 bg-slate-50 rounded-xl p-3">
                      No digital orders for this client.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {clientOrders.map((ord) => (
                        <div
                          key={ord.id}
                          className="p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-900">
                              {ord.productTitle}{" "}
                              <span className="font-mono text-[11px] text-slate-400">
                                (#{ord.id})
                              </span>
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Amount: <strong>{Number(ord.amount || 0).toLocaleString()} ETB</strong>
                              {ord.paymentReference ? ` · Ref: ${ord.paymentReference}` : ""}
                            </p>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800 uppercase">
                            {ord.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
