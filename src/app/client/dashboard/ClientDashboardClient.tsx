// src/app/client/dashboard/ClientDashboardClient.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useLanguage } from "@/components/public/LanguageProvider";
import StudentClassroomWorkspace from "@/components/courses/StudentClassroomWorkspace";
import InstructorTeachingWorkspace from "@/components/courses/InstructorTeachingWorkspace";
import InstructorEarnings from "@/components/courses/InstructorEarnings";

type TabKey =
  | "overview"
  | "orders"
  | "courses"
  | "classroom"
  | "instructor"
  | "notifications"
  | "settings";

function isValidPhoneClient(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-()]/g, "");
  return (
    /^(\+?251|0)?[79]\d{8}$/.test(cleaned) || /^\+?\d{8,15}$/.test(cleaned)
  );
}

export default function ClientDashboardClient({
  customer,
  enrollments,
  orders,
  instructor,
  isInstructor,
  notifications: initialNotifications,
}: {
  customer: any;
  enrollments: any[];
  orders: any[];
  instructor: any;
  isInstructor: boolean;
  notifications: any[];
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const isAm = lang === "am";

  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState(
    enrollments[0]?.enrollmentId || ""
  );
  const [notifications, setNotifications] = useState(initialNotifications);

  // Settings
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(customer.fullName || "");
  const [phone, setPhone] = useState(customer.phone || "");
  const [city, setCity] = useState(customer.city || "");
  const [address, setAddress] = useState(customer.address || "");
  const [avatarUrl, setAvatarUrl] = useState(customer.avatarUrl || "");
  const [about, setAbout] = useState(customer.about || "");
  const [bankName, setBankName] = useState(instructor?.bankName || customer.bankName || "");
  const [accountName, setAccountName] = useState(
    instructor?.accountName || customer.accountName || customer.fullName || ""
  );
  const [accountNumber, setAccountNumber] = useState(
    instructor?.accountNumber || customer.accountNumber || ""
  );

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isApprovedInstructor = isInstructor && instructor;
  const is5050Instructor = instructor?.revenueShareMode === "independent_50_50";
  const earnedBirr = Number(instructor?.balanceEarned || 0);
  const withdrawnBirr = Number(instructor?.balanceWithdrawn || 0);
  const pendingBirr = Number(instructor?.pendingWithdrawal || 0);
  const availableBirr = Math.max(0, earnedBirr - withdrawnBirr - pendingBirr);

  const activeEnrollment = enrollments.find(
    (e) => e.enrollmentId === selectedEnrollmentId
  ) || enrollments[0] || null;

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const pendingOrders = orders.filter(
    (o) => String(o.status || "").toLowerCase() === "pending"
  );
  const approvedOrders = orders.filter((o) =>
    ["approved", "verified", "paid", "completed"].includes(
      String(o.status || "").toLowerCase()
    )
  );

  async function handleAvatarFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!isEditing) return;
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setMessage(isAm ? "❌ የፎቶ መጠን ከ 5MB ማለፍ የለበትም።" : "❌ Photo must be 5MB or less.");
      return;
    }
    setUploadingAvatar(true);
    setMessage(isAm ? "⏳ ፎቶ በመጫን ላይ..." : "⏳ Uploading...");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "click-computer/profiles");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !(data.url || data.secure_url)) {
        setMessage(`❌ ${data.error || "Upload failed"}`);
      } else {
        setAvatarUrl(data.url || data.secure_url);
        setMessage(isAm ? "✅ ፎቶ ተጭኗል! 'አስቀምጥ' ይጫኑ።" : "✅ Photo uploaded!");
      }
    } catch (err: any) {
      setMessage(`❌ ${err.message}`);
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim()) {
      setMessage(isAm ? "❌ ሙሉ ስም ግዴታ ነው።" : "❌ Full name required.");
      return;
    }
    if (!isValidPhoneClient(phone)) {
      setMessage(isAm ? "❌ ትክክለኛ ስልክ ቁጥር ያስገቡ።" : "❌ Valid phone required.");
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/client/account", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          city: city.trim(),
          address: address.trim(),
          photoUrl: avatarUrl.trim(),
          about: about.trim(),
          bankName: bankName.trim(),
          accountName: accountName.trim(),
          accountNumber: accountNumber.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setMessage(`❌ ${data.error || "Save failed"}`);
      } else {
        setMessage(isAm ? "✅ በስኬት ተቀምጧል!" : "✅ Saved successfully!");
        setIsEditing(false);
        window.dispatchEvent(new Event("client-auth-changed"));
        router.refresh();
      }
    } catch (err: any) {
      setMessage(`❌ ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  async function markNotifRead(id: string) {
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_read", id }),
    });
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  }

  function renderStatusBadge(status: string) {
    const s = String(status || "pending").toLowerCase();
    if (["approved", "verified", "paid", "completed", "enrolled", "active"].includes(s)) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          ✅ {isAm ? "ጸድቋል" : "Approved"}
        </span>
      );
    }
    if (["rejected", "cancelled", "failed"].includes(s)) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
          ❌ {isAm ? "ተከልክሏል" : "Rejected"}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
        ⏳ {isAm ? "በመጠባበቅ" : "Pending"}
      </span>
    );
  }

  const initials = (fullName || customer.email || "U").trim().charAt(0).toUpperCase();
  const inputClass = isEditing
    ? "w-full rounded-xl border border-sky-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:ring-2 focus:ring-blue-600 outline-none"
    : "w-full rounded-xl border border-slate-200 bg-slate-100/80 px-3.5 py-2.5 text-sm text-slate-600 cursor-not-allowed outline-none";

  // ✅ ታቦች
  const tabs = [
    { key: "overview" as TabKey, label: "📊 " + (isAm ? "አጠቃላይ" : "Overview"), badge: 0 },
    { key: "orders" as TabKey, label: "📦 " + (isAm ? "ኦርደሮች" : "Orders"), badge: orders.length },
    { key: "courses" as TabKey, label: "🎓 " + (isAm ? "ስልጠናዎች" : "Courses"), badge: enrollments.length },
    { key: "classroom" as TabKey, label: "🏫 " + (isAm ? "መማሪያ" : "Classroom"), badge: 0 },
  ];
  if (isApprovedInstructor) {
    tabs.push({ key: "instructor" as TabKey, label: "👨‍🏫 " + (isAm ? "አሰልጣኝ" : "Instructor"), badge: 0 });
  }
  tabs.push(
    { key: "notifications" as TabKey, label: "🔔 " + (isAm ? "ማሳወቂያ" : "Alerts"), badge: unreadCount },
    { key: "settings" as TabKey, label: "⚙️ " + (isAm ? "ሴቲንግ" : "Settings"), badge: 0 }
  );

  return (
    <main className="bg-gradient-to-br from-slate-50 via-white to-sky-50/30 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* HERO HEADER */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-950 via-blue-800 to-sky-600 text-white p-6 sm:p-8 shadow-xl">
          <div className="absolute top-0 right-0 w-64 h-64 bg-sky-400/20 rounded-full blur-3xl -mr-20 -mt-20" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-400/20 rounded-full blur-2xl -ml-16 -mb-16" />

          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="w-20 h-20 rounded-2xl bg-white/20 border-2 border-white/40 flex items-center justify-center overflow-hidden backdrop-blur-sm shrink-0">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={fullName} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-3xl font-extrabold">{initials}</span>
                  )}
                </div>
                {isApprovedInstructor && (
                  <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-orange-500 border-2 border-white flex items-center justify-center text-sm shadow-lg">
                    👨‍🏫
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-sky-200 uppercase tracking-wider">
                  Client ID: {customer.customerId}
                </p>
                <h1 className="text-2xl sm:text-3xl font-extrabold mt-1 truncate">
                  {isAm ? "እንኳን ደህና መጡ" : "Welcome"}, {fullName}!
                </h1>
                <p className="text-sm text-sky-100 mt-1 truncate">
                  {customer.email} {phone ? `· ${phone}` : ""}
                </p>
                {about && (
                  <p className="text-xs text-sky-100/80 mt-1 line-clamp-1 italic">
                    "{about}"
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href="/courses"
                className="px-4 py-2.5 rounded-xl bg-white/95 text-blue-900 hover:bg-white text-xs font-extrabold shadow-lg transition"
              >
                🎓 {isAm ? "አዲስ ኮርስ" : "New Course"}
              </Link>
              <Link
                href="/store/digital"
                className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-extrabold shadow-lg transition"
              >
                💎 {isAm ? "ዲጂታል" : "Digital"}
              </Link>
              <Link
                href="/store"
                className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/20 transition"
              >
                🛍️ {isAm ? "ሱቅ" : "Store"}
              </Link>
            </div>
          </div>
        </div>

        {/* STATS CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-md transition group">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-xl group-hover:scale-110 transition">
                📦
              </div>
              <span className="text-[10px] font-bold uppercase text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                {isAm ? "ጠቅላላ" : "Total"}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-2">{isAm ? "ኦርደሮች" : "Orders"}</p>
            <p className="text-2xl font-extrabold text-slate-900">{orders.length}</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-md transition group">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-xl group-hover:scale-110 transition">
                ✅
              </div>
              <span className="text-[10px] font-bold uppercase text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                {isAm ? "ጸድቋል" : "Done"}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-2">{isAm ? "የጸደቁ" : "Approved"}</p>
            <p className="text-2xl font-extrabold text-emerald-700">{approvedOrders.length}</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-md transition group">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-xl group-hover:scale-110 transition">
                ⏳
              </div>
              <span className="text-[10px] font-bold uppercase text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md">
                {isAm ? "በመጠባበቅ" : "Pending"}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-2">{isAm ? "በመጠባበቅ ላይ" : "Pending"}</p>
            <p className="text-2xl font-extrabold text-amber-600">{pendingOrders.length}</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-md transition group">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-sky-50 flex items-center justify-center text-xl group-hover:scale-110 transition">
                🎓
              </div>
              <span className="text-[10px] font-bold uppercase text-sky-600 bg-sky-50 px-2 py-0.5 rounded-md">
                {isAm ? "ኮርሶች" : "Courses"}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-2">{isAm ? "የተመዘገቡ" : "Enrolled"}</p>
            <p className="text-2xl font-extrabold text-sky-700">{enrollments.length}</p>
          </div>
        </div>

        {/* NAVIGATION TABS */}
        <div className="sticky top-16 z-20 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 shadow-sm p-2">
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={`relative px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeTab === t.key
                    ? "bg-gradient-to-r from-blue-600 to-sky-600 text-white shadow-md"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {t.label}
                {t.badge > 0 && (
                  <span
                    className={`ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold ${
                      activeTab === t.key
                        ? "bg-white text-blue-600"
                        : "bg-rose-500 text-white"
                    }`}
                  >
                    {t.badge > 9 ? "9+" : t.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* ============ TAB CONTENT ============ */}

        {/* OVERVIEW */}
        {activeTab === "overview" && (
          <div className="grid lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 space-y-4">
              {/* Quick Actions */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <h2 className="text-sm font-extrabold text-slate-900 mb-4 flex items-center gap-2">
                  ⚡ {isAm ? "ፈጣን እርምጃዎች" : "Quick Actions"}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <Link
                    href="/courses"
                    className="p-3 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-center transition group"
                  >
                    <div className="text-2xl mb-1 group-hover:scale-110 transition">🎓</div>
                    <p className="text-[11px] font-bold text-blue-700">
                      {isAm ? "ኮርስ ተመዝገብ" : "Enroll"}
                    </p>
                  </Link>
                  <Link
                    href="/store/digital"
                    className="p-3 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-center transition group"
                  >
                    <div className="text-2xl mb-1 group-hover:scale-110 transition">💎</div>
                    <p className="text-[11px] font-bold text-purple-700">
                      {isAm ? "ዲጂታል" : "Digital"}
                    </p>
                  </Link>
                  <Link
                    href="/store"
                    className="p-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-center transition group"
                  >
                    <div className="text-2xl mb-1 group-hover:scale-110 transition">🛍️</div>
                    <p className="text-[11px] font-bold text-emerald-700">
                      {isAm ? "ሱቅ" : "Store"}
                    </p>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setActiveTab("messages" as any)}
                    className="p-3 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200 text-center transition group"
                  >
                    <div className="text-2xl mb-1 group-hover:scale-110 transition">✉️</div>
                    <p className="text-[11px] font-bold text-orange-700">
                      {isAm ? "መልዕክት" : "Messages"}
                    </p>
                  </button>
                </div>
              </div>

              {/* Recent Orders */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-extrabold text-slate-900">
                    📦 {isAm ? "የቅርብ ጊዜ ኦርደሮች" : "Recent Orders"}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab("orders")}
                    className="text-[11px] font-bold text-blue-600 hover:underline"
                  >
                    {isAm ? "ሁሉንም →" : "View All →"}
                  </button>
                </div>
                {orders.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">
                    {isAm ? "እስካሁን ምንም ኦርደር የለም" : "No orders yet"}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {orders.slice(0, 3).map((o) => (
                      <div
                        key={o.id}
                        className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 hover:border-sky-200 transition"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {o.productTitle}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            #{o.id} · {Number(o.price).toLocaleString()} ETB
                          </p>
                        </div>
                        {renderStatusBadge(o.status)}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar — Notifications + Instructor */}
            <div className="space-y-4">
              {isApprovedInstructor && (
                <div className="bg-gradient-to-br from-orange-500 to-amber-500 rounded-2xl p-5 text-white shadow-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-2xl">👨‍🏫</span>
                    <span className="text-xs font-bold bg-white/20 px-2 py-0.5 rounded-md">
                      {isAm ? "አሰልጣኝ" : "Instructor"}
                    </span>
                  </div>
                  <p className="text-xs opacity-90">{isAm ? "ያለ ገቢ" : "Available"}</p>
                  <p className="text-3xl font-extrabold mt-1">
                    {availableBirr.toLocaleString()} <span className="text-sm">ETB</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("instructor")}
                    className="mt-3 w-full py-2 rounded-xl bg-white text-orange-700 text-xs font-bold hover:bg-orange-50 transition"
                  >
                    {isAm ? "የአሰልጣኝ ክፍል →" : "Instructor Workspace →"}
                  </button>
                </div>
              )}

              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    🔔 {isAm ? "ማሳወቂያዎች" : "Notifications"}
                  </h3>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                      {unreadCount} {isAm ? "አዲስ" : "new"}
                    </span>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    {isAm ? "አዲስ ማሳወቂያ የለም" : "No notifications"}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {notifications.slice(0, 3).map((n) => (
                      <div
                        key={n.id}
                        className={`p-2.5 rounded-lg text-xs border ${
                          !n.isRead
                            ? "bg-sky-50 border-sky-200"
                            : "bg-slate-50 border-slate-100"
                        }`}
                      >
                        <p className="font-bold text-slate-900 line-clamp-1">
                          {n.title}
                        </p>
                        <p className="text-[10px] text-slate-600 mt-0.5 line-clamp-2">
                          {n.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ORDERS */}
        {activeTab === "orders" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-lg font-extrabold text-slate-900">
                📦 {isAm ? "የእኔ ኦርደሮች" : "My Orders"}
              </h2>
              <div className="flex gap-2 text-[11px] font-bold">
                <Link href="/store" className="text-blue-700 hover:underline">
                  + {isAm ? "ፊዚካል" : "Physical"}
                </Link>
                <Link href="/store/digital" className="text-purple-700 hover:underline">
                  + {isAm ? "ዲጂታል" : "Digital"}
                </Link>
              </div>
            </div>

            {orders.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-4xl mb-2">📭</p>
                <p className="text-sm text-slate-500 mb-4">
                  {isAm ? "እስካሁን ምንም ኦርደር አላደረጉም" : "No orders yet"}
                </p>
                <Link
                  href="/store/digital"
                  className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
                >
                  {isAm ? "ዲጂታል ሱቅ ይጎብኙ" : "Explore Digital Store"}
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="p-4 rounded-xl border border-slate-200 hover:border-sky-300 hover:shadow-sm transition"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="text-[10px] font-mono text-slate-400">
                            #{order.id}
                          </span>
                          {renderStatusBadge(order.status)}
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 truncate">
                          {order.productTitle}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          💰 {Number(order.price).toLocaleString()} ETB · 📅{" "}
                          {order.createdAt?.slice(0, 10)}
                        </p>
                      </div>
                      {String(order.status || "").toLowerCase() === "approved" && order.downloadToken && (
                        <a
                          href={`/api/digital/download?token=${order.downloadToken}`}
                          className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm whitespace-nowrap"
                        >
                          ⬇️ {isAm ? "ዳውንሎድ" : "Download"}
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* COURSES */}
        {activeTab === "courses" && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-lg font-extrabold text-slate-900">
                  🎓 {isAm ? "የተመዘገቡ ስልጠናዎች" : "My Enrollments"}
                </h2>
                <Link
                  href="/courses"
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                >
                  + {isAm ? "አዲስ ተመዝገብ" : "New Enrollment"}
                </Link>
              </div>

              {enrollments.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  {isAm ? "እስካሁን በምንም ስልጠና አልተመዘገቡም" : "No enrollments yet"}
                </p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  {enrollments.map((en) => (
                    <div
                      key={en.enrollmentId}
                      className="rounded-xl border border-sky-200 bg-gradient-to-br from-sky-50/50 to-white p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900">
                          {en.courseTitle}
                        </h3>
                        {renderStatusBadge(en.enrollmentStatus)}
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-100">
                        <span>
                          💳 {isAm ? "የተከፈለ" : "Paid"}:
                          <strong className="ml-1 text-blue-700">
                            {Number(en.paidAmount).toLocaleString()}
                          </strong>{" "}
                          / {Number(en.totalFee).toLocaleString()} ETB
                        </span>
                      </div>

                      {en.startDate && (
                        <p className="text-xs text-blue-700 font-semibold">
                          📅 {isAm ? "የሚጀምርበት" : "Starts"}: {en.startDate}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedEnrollmentId(en.enrollmentId);
                            setActiveTab("classroom");
                          }}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
                        >
                          🏫 {isAm ? "መማሪያ ክፍል" : "Classroom"}
                        </button>
                        {en.certificateStatus === "issued" && (
                          <Link
                            href={`/courses/certificate/${en.enrollmentId}`}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                          >
                            🏆 {isAm ? "ሰርትፊኬት" : "Certificate"}
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* CLASSROOM */}
        {activeTab === "classroom" && (
          <div>
            {activeEnrollment ? (
              <StudentClassroomWorkspace
                enrollment={activeEnrollment}
                course={null}
              />
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                <p className="text-4xl mb-3">🏫</p>
                <p className="text-sm text-slate-500 mb-4">
                  {isAm ? "በመጀመሪያ በስልጠና ይመዝገቡ" : "Enroll in a course first"}
                </p>
                <Link
                  href="/courses"
                  className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
                >
                  🎓 {isAm ? "ወደ ኮርሶች" : "Browse Courses"}
                </Link>
              </div>
            )}
          </div>
        )}

        {/* INSTRUCTOR */}
        {activeTab === "instructor" && isApprovedInstructor && (
          <div className="space-y-4">
            <InstructorEarnings />
            <InstructorTeachingWorkspace
              instructorId={instructor.instructorId}
              instructorName={instructor.fullName}
              courses={[]}
              students={[]}
            />
          </div>
        )}

        {/* NOTIFICATIONS */}
        {activeTab === "notifications" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
            <h2 className="text-lg font-extrabold text-slate-900 mb-4">
              🔔 {isAm ? "ማሳወቂያዎች" : "Notifications"} ({notifications.length})
            </h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                {isAm ? "ማሳወቂያ የለም" : "No notifications"}
              </p>
            ) : (
              <div className="space-y-2">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 rounded-xl border transition ${
                      !n.isRead
                        ? "bg-sky-50/70 border-sky-300 shadow-sm"
                        : "bg-white border-slate-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        {!n.isRead && (
                          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                        )}
                        {n.title}
                      </h3>
                      <span className="text-[10px] text-slate-400 whitespace-nowrap">
                        {n.createdAt?.slice(0, 16).replace("T", " ")}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700">{n.message}</p>
                    <div className="flex gap-2 mt-2">
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => markNotifRead(n.id)}
                          className="text-[11px] font-bold text-sky-700 hover:underline"
                        >
                          ✓ {isAm ? "አንብቤዋለሁ" : "Mark read"}
                        </button>
                      )}
                      {n.link && (
                        <Link
                          href={n.link}
                          className="text-[11px] font-bold text-orange-600 hover:underline"
                        >
                          → {isAm ? "ይመልከቱ" : "View"}
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SETTINGS */}
        {activeTab === "settings" && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 max-w-3xl space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  ⚙️ {isAm ? "ሴቲንግ እና ፕሮፋይል" : "Settings & Profile"}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isEditing
                    ? isAm
                      ? "መረጃዎን ያስተካክሉ"
                      : "Editing active"
                    : isAm
                    ? "ለማስተካከል 'Edit' ይጫኑ"
                    : "Click Edit to modify"}
                </p>
              </div>
              {!isEditing ? (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                >
                  ✏️ Edit Profile
                </button>
              ) : (
                <span className="px-3 py-1 rounded-full bg-sky-50 text-blue-800 border border-sky-200 text-xs font-bold">
                  🔓 {isAm ? "ክፍት" : "Active"}
                </span>
              )}
            </div>

            {/* Photo */}
            <div className="flex flex-wrap items-center gap-4 p-4 rounded-2xl bg-sky-50/50 border border-sky-100">
              <div className="w-20 h-20 rounded-2xl bg-sky-100 border border-sky-200 flex items-center justify-center overflow-hidden shrink-0">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={fullName} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl font-extrabold text-blue-700">{initials}</span>
                )}
              </div>
              <div className="flex-1 space-y-2 min-w-[200px]">
                <p className="text-sm font-bold text-slate-900">
                  {isAm ? "የፕሮፋይል ፎቶ" : "Profile Photo"}
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarFileChange}
                  disabled={!isEditing || uploadingAvatar}
                  className="hidden"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!isEditing || uploadingAvatar}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-50"
                  >
                    {uploadingAvatar ? "⏳ Uploading..." : "📷 " + (isAm ? "ፎቶ ምረጥ" : "Choose Photo")}
                  </button>
                  {avatarUrl && (
                    <button
                      type="button"
                      disabled={!isEditing}
                      onClick={() => setAvatarUrl("")}
                      className="px-3 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-bold hover:bg-rose-50"
                    >
                      {isAm ? "አስወግድ" : "Remove"}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Personal Info */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  {isAm ? "ሙሉ ስም *" : "Full Name *"}
                </label>
                <input
                  type="text"
                  required
                  disabled={!isEditing || saving}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  {isAm ? "ስልክ *" : "Phone *"}
                </label>
                <input
                  type="tel"
                  required
                  disabled={!isEditing || saving}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  {isAm ? "ከተማ" : "City"}
                </label>
                <input
                  type="text"
                  disabled={!isEditing || saving}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  {isAm ? "አድራሻ" : "Address"}
                </label>
                <input
                  type="text"
                  disabled={!isEditing || saving}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                {isAm ? "ስለ እኔ (Bio)" : "About Me"}
              </label>
              <textarea
                rows={2}
                disabled={!isEditing || saving}
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                placeholder={isAm ? "ስለ ራስዎ..." : "About yourself..."}
                className={inputClass}
              />
            </div>

            {/* Bank Info — Only for Instructors */}
            {isApprovedInstructor && (
              <div className="p-4 rounded-2xl bg-orange-50/60 border border-orange-200 space-y-3">
                <p className="text-sm font-bold text-orange-900">
                  🏦 {isAm ? "የባንክ መረጃ (ለአሰልጣኞች)" : "Bank Info (Instructor)"}
                </p>
                <div className="grid sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    disabled={!isEditing || saving}
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder={isAm ? "የባንክ ስም" : "Bank Name"}
                    className={inputClass}
                  />
                  <input
                    type="text"
                    disabled={!isEditing || saving}
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder={isAm ? "የአካውንት ስም" : "Account Name"}
                    className={inputClass}
                  />
                  <input
                    type="text"
                    disabled={!isEditing || saving}
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder={isAm ? "የአካውንት ቁጥር" : "Account Number"}
                    className={inputClass}
                  />
                </div>
              </div>
            )}

            {message && (
              <p className="text-xs font-bold text-blue-900 bg-sky-50 border border-sky-200 rounded-xl px-3.5 py-2.5">
                {message}
              </p>
            )}

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="submit"
                disabled={!isEditing || saving || uploadingAvatar}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm transition disabled:opacity-50"
              >
                {saving ? "⏳ Saving..." : "💾 " + (isAm ? "አስቀምጥ" : "Save Changes")}
              </button>
              {isEditing && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setIsEditing(false);
                    setMessage("");
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50"
                >
                  {isAm ? "ሰርዝ" : "Cancel"}
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
