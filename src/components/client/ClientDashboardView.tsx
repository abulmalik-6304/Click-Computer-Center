// src/components/client/ClientDashboardView.tsx
"use client";

import { useRef, useState } from "react";
import Link from "next/link";

export interface ClientOrderItem {
  id: string;
  productId: string;
  productTitle: string;
  price: number;
  paymentMethod?: string;
  paymentReference?: string;
  status: "pending" | "approved" | "rejected" | string;
  downloadToken?: string;
  downloadUrl?: string;
  downloadCount?: number;
  downloadLimit?: number;
  notes?: string;
  createdAt?: string;
  approvedAt?: string;
}

export interface ClientEnrollmentItem {
  id: string;
  courseId?: string;
  courseTitle: string;
  courseCategory?: string;
  scheduleOrMode?: string;
  fee: number;
  paymentStatus: "paid" | "pending" | "unpaid" | "rejected" | string;
  enrollmentStatus: "enrolled" | "pending" | "active" | "completed" | "cancelled" | string;
  paymentReference?: string;
  progressPercent?: number;
  enrolledAt?: string;
  notes?: string;
}

export interface ClientProfileData {
  name: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  joinedAt?: string;
}

interface ClientDashboardViewProps {
  profile: ClientProfileData;
  orders: ClientOrderItem[];
  enrollments: ClientEnrollmentItem[];
  onRefresh?: () => Promise<void> | void;
  onSaveProfile?: (updated: { name: string; phone: string; avatarUrl: string }) => Promise<void>;
  onUploadAvatar?: (file: File) => Promise<string>;
}

function getOrderStatusBadge(status: string) {
  const s = (status || "pending").toLowerCase();
  if (s === "approved" || s === "paid" || s === "completed") {
    return {
      label: "Approved · ተረጋግጧል",
      cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };
  }
  if (s === "rejected" || s === "cancelled") {
    return {
      label: "Rejected · ውድቅ ተደርጓል",
      cls: "bg-rose-50 text-rose-700 border-rose-200",
    };
  }
  return {
    label: "Pending · በመጠባበቅ ላይ",
    cls: "bg-amber-50 text-amber-800 border-amber-200",
  };
}

function getEnrollmentBadge(enrollmentStatus: string, paymentStatus: string) {
  const e = (enrollmentStatus || "pending").toLowerCase();
  const p = (paymentStatus || "pending").toLowerCase();

  if (e === "completed") {
    return {
      label: "Completed · ተጠናቋል",
      cls: "bg-indigo-50 text-indigo-700 border-indigo-200",
    };
  }
  if (p === "paid" || e === "active" || e === "enrolled") {
    return {
      label: p === "paid" ? "Enrolled & Paid · የተመዘገበና የተከፈለ" : "Enrolled · ተመዝግቧል",
      cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };
  }
  if (p === "rejected" || e === "cancelled") {
    return {
      label: "Rejected · ተሰርዟል",
      cls: "bg-rose-50 text-rose-700 border-rose-200",
    };
  }
  return {
    label: "Pending Verification · ክፍያ በመረጋገጥ ላይ",
    cls: "bg-amber-50 text-amber-800 border-amber-200",
  };
}

export default function ClientDashboardView({
  profile,
  orders,
  enrollments,
  onRefresh,
  onSaveProfile,
  onUploadAvatar,
}: ClientDashboardViewProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "orders" | "courses" | "settings">("overview");
  const [refreshing, setRefreshing] = useState(false);

  // Profile & Avatar state (No Copy Link feature)
  const [name, setName] = useState(profile.name || "");
  const [phone, setPhone] = useState(profile.phone || "");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl || "");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const approvedOrdersCount = orders.filter(
    (o) => String(o.status).toLowerCase() === "approved"
  ).length;

  const activeCoursesCount = enrollments.filter(
    (c) => !["cancelled", "rejected"].includes(String(c.enrollmentStatus).toLowerCase())
  ).length;

  async function handleRefreshClick() {
    if (!onRefresh) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }

  async function handleAvatarFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setSettingsMsg(null);
    setUploadingAvatar(true);

    try {
      if (onUploadAvatar) {
        const uploadedUrl = await onUploadAvatar(file);
        setAvatarUrl(uploadedUrl);
      } else {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/client/profile/avatar", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok || !data?.url) {
          throw new Error(data?.error || "የፕሮፋይል ፎቶ መጫን አልተቻለም።");
        }
        setAvatarUrl(data.url);
      }
      setSettingsMsg({
        type: "ok",
        text: "የፕሮፋይል ፎቶ ተዘጋጅቷል። ለማስቀመጥ 'Save Changes' ይጫኑ።",
      });
    } catch (err: any) {
      setSettingsMsg({
        type: "err",
        text: err?.message || "ፎቶ በመጫን ላይ ስህተት አጋጥሟል።",
      });
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  }

  async function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setSettingsMsg(null);

    try {
      if (onSaveProfile) {
        await onSaveProfile({
          name: name.trim(),
          phone: phone.trim(),
          avatarUrl: avatarUrl.trim(),
        });
      } else {
        const res = await fetch("/api/client/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            phone: phone.trim(),
            avatarUrl: avatarUrl.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || "መረጃውን ማስቀመጥ አልተቻለም።");
        }
      }
      setSettingsMsg({
        type: "ok",
        text: "የፕሮፋይል መረጃዎ በተሳካ ሁኔታ ተቀምጧል።",
      });
    } catch (err: any) {
      setSettingsMsg({
        type: "err",
        text: err?.message || "ስህተት አጋጥሟል።",
      });
    } finally {
      setSavingProfile(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Client Header */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-sky-100 border border-sky-200 overflow-hidden flex items-center justify-center shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={name || profile.name || "Client"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-2xl font-extrabold text-sky-700">
                  {(name || profile.name || "U").charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div>
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 mb-1">
                Client Portal · የደንበኛ ዳሽቦርድ
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {name || profile.name || "Welcome"}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">{profile.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onRefresh && (
              <button
                type="button"
                onClick={handleRefreshClick}
                disabled={refreshing}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition"
              >
                {refreshing ? "↻ በማደስ ላይ..." : "↻ Refresh Status"}
              </button>
            )}
            <Link
              href="/store/digital"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
            >
              💎 Digital Store
            </Link>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className="text-left bg-white rounded-2xl border border-slate-200 p-4 hover:border-sky-300 transition shadow-sm"
          >
            <p className="text-xs font-semibold text-slate-500">Orders & Downloads</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">
              {orders.length}
            </p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-1">
              {approvedOrdersCount} Ready to Download
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("courses")}
            className="text-left bg-white rounded-2xl border border-slate-200 p-4 hover:border-sky-300 transition shadow-sm"
          >
            <p className="text-xs font-semibold text-slate-500">Enrolled Courses</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">
              {activeCoursesCount}
            </p>
            <p className="text-[11px] text-sky-600 font-semibold mt-1">
              Training & Registration Status
            </p>
          </button>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">Pending Approvals</p>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">
              {orders.filter((o) => String(o.status).toLowerCase() === "pending").length +
                enrollments.filter((c) => String(c.paymentStatus).toLowerCase() === "pending")
                  .length}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Payment / Enrollment checks
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className="text-left bg-white rounded-2xl border border-slate-200 p-4 hover:border-sky-300 transition shadow-sm"
          >
            <p className="text-xs font-semibold text-slate-500">Account Settings</p>
            <p className="text-base font-extrabold text-slate-900 mt-2">
              Profile & Photo
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Update your details
            </p>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200">
          {[
            { id: "overview", label: "📊 Overview" },
            { id: "orders", label: `📦 Orders & Downloads (${orders.length})` },
            { id: "courses", label: `🎓 Enroll & Courses (${enrollments.length})` },
            { id: "settings", label: "⚙️ Settings" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
                activeTab === tab.id
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Recent Orders Summary */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900">
                  📦 Recent Digital Orders
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("orders")}
                  className="text-xs font-bold text-sky-600 hover:underline"
                >
                  View All →
                </button>
              </div>

              {orders.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  እስካሁን የዲጂታል ፕሮዳክት ትዕዛዝ የለዎትም።
                </p>
              ) : (
                <div className="space-y-3">
                  {orders.slice(0, 3).map((ord) => {
                    const badge = getOrderStatusBadge(ord.status);
                    const downloadHref =
                      ord.downloadUrl ||
                      (ord.downloadToken
                        ? `/api/digital-orders/download?token=${encodeURIComponent(ord.downloadToken)}`
                        : "");

                    return (
                      <div
                        key={ord.id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {ord.productTitle}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {Number(ord.price).toLocaleString()} ETB · #{ord.id}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                          {String(ord.status).toLowerCase() === "approved" && downloadHref && (
                            <a
                              href={downloadHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                            >
                              ⬇ Download
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recent Enrolled Courses Summary */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900">
                  🎓 Enrolled Courses & Training
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("courses")}
                  className="text-xs font-bold text-sky-600 hover:underline"
                >
                  View All →
                </button>
              </div>

              {enrollments.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  እስካሁን የተመዘገቡበት ስልጠና ወይም ኮርስ የለም።
                </p>
              ) : (
                <div className="space-y-3">
                  {enrollments.slice(0, 3).map((enr) => {
                    const badge = getEnrollmentBadge(enr.enrollmentStatus, enr.paymentStatus);
                    return (
                      <div
                        key={enr.id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {enr.courseTitle}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {enr.scheduleOrMode || "Training"} ·{" "}
                            {enr.fee > 0 ? `${Number(enr.fee).toLocaleString()} ETB` : "Free / Registered"}
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: ORDERS & DOWNLOADS */}
        {activeTab === "orders" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                📦 Orders & Downloads · የዲጂታል ትዕዛዞች እና ማውረጃዎች
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                ክፍያዎ ከተረጋገጠ (Approved) በኋላ የገዙትን ፋይል ሊንክ እዚህ ያገኛሉ። ውድቅ ከተደረገ (Rejected) ምክንያቱ ይታያል።
              </p>
            </div>

            {orders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center space-y-3">
                <p className="text-3xl">📦</p>
                <p className="text-sm font-semibold text-slate-600">
                  ምንም የተመዘገበ የዲጂታል ትዕዛዝ የለም።
                </p>
                <Link
                  href="/store/digital"
                  className="inline-block px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  Browse Digital Products
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((ord) => {
                  const statusLower = String(ord.status || "pending").toLowerCase();
                  const isApproved = statusLower === "approved";
                  const isRejected = statusLower === "rejected";
                  const badge = getOrderStatusBadge(statusLower);

                  const downloadHref =
                    ord.downloadUrl ||
                    (ord.downloadToken
                      ? `/api/digital-orders/download?token=${encodeURIComponent(ord.downloadToken)}`
                      : "");

                  return (
                    <div
                      key={ord.id}
                      className="rounded-2xl border border-slate-200 p-4 sm:p-5 bg-slate-50/40 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-base font-extrabold text-slate-900">
                              {ord.productTitle}
                            </h3>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            Order ID: <span className="font-semibold text-slate-700">{ord.id}</span> ·
                            Amount:{" "}
                            <span className="font-semibold text-slate-700">
                              {Number(ord.price).toLocaleString()} ETB
                            </span>
                            {ord.paymentReference ? ` · Ref: ${ord.paymentReference}` : ""}
                          </p>
                        </div>

                        {isApproved && downloadHref && (
                          <a
                            href={downloadHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm transition shrink-0"
                          >
                            <span>⬇ Download File</span>
                          </a>
                        )}
                      </div>

                      {/* Status Details Box */}
                      {isApproved && (
                        <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
                          <span>
                            ✅ ክፍያዎ ተረጋግጧል። ፋይሉን ከላይ ባለው ቁልፍ ማውረድ ይችላሉ።
                          </span>
                          {typeof ord.downloadLimit === "number" && ord.downloadLimit > 0 && (
                            <span className="font-bold">
                              Downloads: {ord.downloadCount ?? 0} / {ord.downloadLimit}
                            </span>
                          )}
                        </div>
                      )}

                      {statusLower === "pending" && (
                        <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
                          ⏳ የክፍያ ማረጋገጫዎ በአስተዳዳሪ እየተጣራ ነው። ሲጸድቅ የማውረጃ ሊንኩ እዚህ ይከፈታል።
                        </div>
                      )}

                      {isRejected && (
                        <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-900">
                          ❌ ትዕዛዝዎ ተቀባይነት አላገኘም (Rejected)
                          {ord.notes ? ` — ምክንያት: ${ord.notes}` : "."}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: ENROLL & COURSES */}
        {activeTab === "courses" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                🎓 Enroll & Courses · የኮርስ ምዝገባ እና የክፍያ ሁኔታ
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                ኢንሮል ያደረጉባቸውን ኮርሶች/ስልጠናዎች ምዝገባ እና የክፍያ ማረጋገጫ ሁኔታ በትክክል ይከታተሉ።
              </p>
            </div>

            {enrollments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center space-y-2">
                <p className="text-3xl">🎓</p>
                <p className="text-sm font-semibold text-slate-600">
                  እስካሁን የተመዘገቡበት ስልጠና ወይም ኮርስ የለም።
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {enrollments.map((enr) => {
                  const badge = getEnrollmentBadge(enr.enrollmentStatus, enr.paymentStatus);
                  const payLower = String(enr.paymentStatus || "pending").toLowerCase();

                  return (
                    <div
                      key={enr.id}
                      className="rounded-2xl border border-slate-200 p-4 sm:p-5 bg-slate-50/40 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-base font-extrabold text-slate-900">
                              {enr.courseTitle}
                            </h3>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            Enrollment ID: <span className="font-semibold text-slate-700">{enr.id}</span>
                            {enr.courseCategory ? ` · Category: ${enr.courseCategory}` : ""}
                            {enr.scheduleOrMode ? ` · ${enr.scheduleOrMode}` : ""}
                          </p>
                        </div>

                        <div className="text-left sm:text-right">
                          <p className="text-sm font-extrabold text-slate-900">
                            {enr.fee > 0 ? `${Number(enr.fee).toLocaleString()} ETB` : "Registered"}
                          </p>
                          <p className="text-[11px] font-semibold text-slate-500">
                            Payment: {payLower.toUpperCase()}
                            {enr.paymentReference ? ` (${enr.paymentReference})` : ""}
                          </p>
                        </div>
                      </div>

                      {typeof enr.progressPercent === "number" && (
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px] font-bold text-slate-600">
                            <span>Course Progress</span>
                            <span>{Math.min(100, Math.max(0, enr.progressPercent))}%</span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className="h-full bg-sky-600 rounded-full transition-all"
                              style={{
                                width: `${Math.min(100, Math.max(0, enr.progressPercent))}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}

                      {enr.notes && (
                        <p className="text-xs text-slate-600 bg-white rounded-xl border border-slate-200 px-3 py-2">
                          📌 {enr.notes}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SETTINGS (Profile Photo Upload/Edit — NO Copy Link) */}
        {activeTab === "settings" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm max-w-2xl">
            <h2 className="text-lg font-extrabold text-slate-900 mb-1">
              ⚙️ Profile & Account Settings
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              የፕሮፋይል ፎቶዎን እና የመለያ መረጃዎን እዚህ ያዘምኑ።
            </p>

            <form onSubmit={handleProfileSubmit} className="space-y-5">
              {/* Profile Photo Section (Clean — No Copy Link) */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="w-20 h-20 rounded-2xl bg-sky-100 border border-sky-200 overflow-hidden flex items-center justify-center shrink-0">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Profile Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-3xl font-extrabold text-sky-700">
                      {(name || profile.name || "U").charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="space-y-2 flex-1">
                  <p className="text-xs font-extrabold text-slate-800">
                    Profile Photo · የፕሮፋይል ፎቶ
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleAvatarFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingAvatar}
                      onClick={() => avatarInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold transition"
                    >
                      {uploadingAvatar ? "⏳ በመጫን ላይ..." : "📷 Change Photo"}
                    </button>

                    {avatarUrl && (
                      <button
                        type="button"
                        onClick={() => setAvatarUrl("")}
                        className="px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    JPG, PNG ወይም WebP ፎቶ ይምረጡ።
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Full Name · ሙሉ ስም
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Phone Number · ስልክ ቁጥር
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+251 9..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email Address · ኢሜይል
                </label>
                <input
                  type="email"
                  value={profile.email}
                  disabled
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed"
                />
              </div>

              {settingsMsg && (
                <div
                  className={`rounded-xl px-4 py-3 text-xs font-bold ${
                    settingsMsg.type === "ok"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-rose-50 text-rose-800 border border-rose-200"
                  }`}
                >
                  {settingsMsg.text}
                </div>
              )}

              <button
                type="submit"
                disabled={savingProfile || uploadingAvatar}
                className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-extrabold transition shadow-sm"
              >
                {savingProfile ? "በማስቀመጥ ላይ..." : "💾 Save Changes"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
