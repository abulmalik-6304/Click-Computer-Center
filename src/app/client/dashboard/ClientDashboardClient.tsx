// src/app/client/dashboard/ClientDashboardClient.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useLanguage } from "@/components/public/LanguageProvider";

type TabKey = "orders" | "courses" | "notifications" | "settings";

export default function ClientDashboardClient({
  customer,
  orders,
  courses,
  enrollments,
  announcements,
}: {
  customer: any;
  orders: any[];
  courses: any[];
  enrollments: any[];
  announcements: any[];
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const isAm = lang === "am";

  const [activeTab, setActiveTab] = useState<TabKey>("orders");

  // Profile / Settings state
  const [fullName, setFullName] = useState(customer.fullName || "");
  const [phone, setPhone] = useState(customer.phone || "");
  const [city, setCity] = useState(customer.city || "");
  const [address, setAddress] = useState(customer.address || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const approvedOrders = orders.filter((o) =>
    ["approved", "verified", "paid", "completed"].includes(
      String(o.status || "").toLowerCase()
    )
  );
  const pendingOrders = orders.filter(
    (o) =>
      !["approved", "verified", "paid", "completed", "rejected"].includes(
        String(o.status || "").toLowerCase()
      )
  );

  // Build automatic notifications from orders + announcements
  const notifications = [
    ...orders.map((o) => {
      const st = String(o.status || "Pending").toLowerCase();
      const isApproved = ["approved", "verified", "paid", "completed"].includes(st);
      return {
        id: `ord-${o.id}`,
        type: isApproved ? "success" : "info",
        title: isApproved
          ? isAm
            ? `✅ ክፍያዎ ጸድቋል: ${o.itemName}`
            : `✅ Payment Approved: ${o.itemName}`
          : isAm
          ? `⏳ ኦርደር በማረጋገጥ ላይ: ${o.itemName}`
          : `⏳ Order Pending Verification: ${o.itemName}`,
        body: isApproved
          ? isAm
            ? "ክፍያዎ ተረጋግጧል፤ ከ 'ኦርደሮች እና ዳውንሎድ' ክፍል ፋይልዎን ማውረድ ይችላሉ።"
            : "Your payment is verified. You can now download your item from the Orders tab."
          : isAm
          ? "የክፍያ ደረሰኝዎ ደርሶናል፤ እንደተረጋገጠ እዚህ እናሳውቅዎታለን።"
          : "We received your order/receipt. We will notify you once verified.",
        date: o.date || "",
      };
    }),
    ...announcements.map((a) => ({
      id: a.id,
      type: "announcement",
      title: `📢 ${a.title}`,
      body: a.message,
      date: a.date || "",
    })),
  ];

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/client/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone, city, address }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(`❌ ${data.error || (isAm ? "ማስቀመጥ አልተሳካም" : "Update failed")}`);
      } else {
        setMessage(
          isAm ? "✅ የግል መረጃዎ በተሳካ ሁኔታ ተዘምኗል!" : "✅ Profile updated successfully!"
        );
        router.refresh();
      }
    } catch {
      setMessage(isAm ? "❌ የኔትወርክ ችግር" : "❌ Network error");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/client/logout", { method: "POST" });
    router.push("/client/login");
    router.refresh();
  }

  function renderStatusBadge(status: string) {
    const s = String(status || "Pending").toLowerCase();
    if (["approved", "verified", "paid", "completed"].includes(s)) {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          ✅ {isAm ? "ተረጋግጧል" : "Approved"}
        </span>
      );
    }
    if (["rejected", "cancelled", "failed"].includes(s)) {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200">
          ❌ {isAm ? "ተሰርዟል" : "Rejected"}
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
        ⏳ {isAm ? "በመጠባበቅ ላይ" : "Pending"}
      </span>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Welcome Banner */}
        <div className="bg-gradient-to-r from-sky-700 via-blue-700 to-sky-800 text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-sky-200 font-semibold">
              Client ID: {customer.customerId}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
              {isAm ? `እንኳን ደህና መጡ፣ ${fullName}!` : `Welcome back, ${fullName}!`}
            </h1>
            <p className="text-sm text-sky-100 mt-0.5">
              {customer.email} {phone ? `· ${phone}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/store"
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition"
            >
              🛒 {isAm ? "ሱቅ" : "Store"}
            </Link>
            <Link
              href="/store/digital"
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition"
            >
              💎 {isAm ? "ዲጂታል" : "Digital"}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition"
            >
              {isAm ? "ውጣ" : "Logout"}
            </button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">
              {isAm ? "ጠቅላላ ኦርደሮች" : "Total Orders"}
            </p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{orders.length}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">
              {isAm ? "ለዳውንሎድ ዝግጁ" : "Ready / Approved"}
            </p>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1">
              {approvedOrders.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">
              {isAm ? "በማረጋገጥ ላይ" : "Pending Payment"}
            </p>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">
              {pendingOrders.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">
              {isAm ? "የተመዘገቡ ኮርሶች" : "Enrolled Courses"}
            </p>
            <p className="text-2xl font-extrabold text-sky-600 mt-1">
              {enrollments.length}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === "orders"
                ? "bg-sky-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            📦 {isAm ? "ኦርደሮች እና ዳውንሎድ" : "Orders & Downloads"} ({orders.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("courses")}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === "courses"
                ? "bg-sky-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            🎓 {isAm ? "ትምህርት እና ስልጠና" : "My Courses & Training"}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("notifications")}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === "notifications"
                ? "bg-sky-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            🔔 {isAm ? "ማሳወቂያዎች" : "Notifications"} ({notifications.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ml-auto ${
              activeTab === "settings"
                ? "bg-slate-900 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            ⚙️ {isAm ? "ሴቲንግ (ፕሮፋይል)" : "Settings (Profile)"}
          </button>
        </div>

        {/* TAB 1: ORDERS, RECEIPTS & DOWNLOADS */}
        {activeTab === "orders" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-slate-900">
                📦 {isAm ? "የእኔ ኦርደሮች፣ ደረሰኞች እና ዳውንሎዶች" : "My Orders, Receipts & Downloads"}
              </h2>
              <Link
                href="/store/digital"
                className="text-xs font-bold text-sky-700 hover:underline"
              >
                + {isAm ? "አዲስ እቃ ይዘዙ" : "Browse More Items"}
              </Link>
            </div>

            {orders.length === 0 ? (
              <div className="text-center py-12 space-y-3">
                <p className="text-sm text-slate-500">
                  {isAm
                    ? "እስካሁን ምንም ኦርደር አላደረጉም።"
                    : "You haven't placed any orders yet."}
                </p>
                <Link
                  href="/store/digital"
                  className="inline-block px-5 py-2.5 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700"
                >
                  {isAm ? "ዲጂታል ሱቅ ይጎብኙ" : "Explore Digital Store"}
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => {
                  const isApproved = [
                    "approved",
                    "verified",
                    "paid",
                    "completed",
                  ].includes(String(order.status || "").toLowerCase());

                  return (
                    <div
                      key={order.id}
                      className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-sky-300 transition"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-mono text-slate-400">
                            #{order.id}
                          </span>
                          {renderStatusBadge(order.status)}
                          <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                            {order.type}
                          </span>
                        </div>
                        <h3 className="font-bold text-slate-900">{order.itemName}</h3>
                        <p className="text-xs text-slate-500">
                          {Number(order.amount || 0).toLocaleString()} ETB
                          {order.date ? ` · ${order.date}` : ""}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {order.receiptUrl && (
                          <a
                            href={order.receiptUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold"
                          >
                            🧾 {isAm ? "ደረሰኝ እይ" : "View Receipt"}
                          </a>
                        )}

                        {isApproved && order.downloadUrl ? (
                          <a
                            href={order.downloadUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
                          >
                            ⬇️ {isAm ? "ዳውንሎድ አድርግ" : "Download File"}
                          </a>
                        ) : !isApproved ? (
                          <span className="text-xs text-amber-700 font-semibold">
                            {isAm
                              ? "ክፍያው ሲጸድቅ ዳውንሎድ ይከፈታል"
                              : "Download unlocks after approval"}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: COURSES & TRAINING */}
        {activeTab === "courses" && (
          <div className="space-y-6">
            {/* Enrolled Courses */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900">
                🎓 {isAm ? "የተመዘገብኩባቸው ስልጠናዎች" : "My Enrolled Training"} ({enrollments.length})
              </h2>

              {enrollments.length === 0 ? (
                <p className="text-sm text-slate-500">
                  {isAm
                    ? "እስካሁን በምንም ስልጠና አልተመዘገቡም። ከታች ያሉትን ኮርሶች ይመልከቱ።"
                    : "You are not enrolled in any training yet. Browse available courses below."}
                </p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  {enrollments.map((en) => (
                    <div
                      key={en.id}
                      className="rounded-xl border border-sky-200 bg-sky-50/40 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-slate-900">{en.courseName}</h3>
                        {renderStatusBadge(en.paymentStatus)}
                      </div>
                      {en.schedule && (
                        <p className="text-xs text-slate-600">
                          📅 {isAm ? "መርሃ ግብር" : "Schedule"}: {en.schedule}
                        </p>
                      )}
                      {en.notes && (
                        <p className="text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200">
                          💬 {en.notes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Available Courses from Web_Courses_TBL */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900">
                📚 {isAm ? "ያሉ የትምህርት ኮርሶች" : "Available Courses"} ({courses.length})
              </h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {courses.map((course) => (
                  <div
                    key={course.courseId || course.titleEn}
                    className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between hover:border-sky-400 transition"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-2xl">{course.icon || "🎓"}</span>
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-sky-50 text-sky-700">
                          {Number(course.fee || 0).toLocaleString()} ETB
                        </span>
                      </div>
                      <h3 className="font-bold text-slate-900 mt-2">
                        {isAm ? course.titleAm || course.titleEn : course.titleEn || course.titleAm}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                        {isAm
                          ? course.descriptionAm || course.descriptionEn
                          : course.descriptionEn || course.descriptionAm}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-500">
                        ⏱ {isAm ? course.durationAm || course.durationEn : course.durationEn || course.durationAm}
                      </span>
                      {course.youtubePlaylistId ? (
                        <a
                          href={`https://www.youtube.com/playlist?list=${course.youtubePlaylistId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-bold text-red-600 hover:underline"
                        >
                          ▶ {isAm ? "ቪዲዮዎች" : "Lessons"}
                        </a>
                      ) : (
                        <Link
                          href="/courses"
                          className="text-xs font-bold text-sky-700 hover:underline"
                        >
                          {isAm ? "ተመዝገብ →" : "Enroll →"}
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: NOTIFICATIONS */}
        {activeTab === "notifications" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900">
              🔔 {isAm ? "ማሳወቂያዎች እና መልዕክቶች" : "Notifications & Updates"}
            </h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                {isAm ? "በአሁኑ ሰዓት አዲስ ማሳወቂያ የለም።" : "No notifications at the moment."}
              </p>
            ) : (
              <div className="space-y-3">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-slate-200 p-4 bg-slate-50/60 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                      {n.date && (
                        <span className="text-[11px] text-slate-400">{n.date}</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">{n.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SETTINGS (PROFILE) */}
        {activeTab === "settings" && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm max-w-xl space-y-4"
          >
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                ⚙️ {isAm ? "የአካውንት ሴቲንግ (የግል መረጃ)" : "Account Settings (Profile)"}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isAm
                  ? "የግል መረጃዎን እና አድራሻዎን እዚህ ማስተካከል ይችላሉ"
                  : "Update your personal details and contact address"}
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isAm ? "ሙሉ ስም" : "Full Name"}
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAm ? "ስልክ ቁጥር" : "Phone Number"}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAm ? "ከተማ" : "City"}
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isAm ? "አድራሻ" : "Address"}
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            {message && (
              <p className="text-xs font-semibold text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition disabled:opacity-50"
            >
              {saving
                ? isAm
                  ? "በማስቀመጥ ላይ..."
                  : "Saving..."
                : isAm
                ? "ለውጦችን አስቀምጥ"
                : "Save Changes"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
