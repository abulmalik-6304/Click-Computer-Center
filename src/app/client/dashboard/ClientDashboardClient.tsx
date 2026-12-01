// src/app/client/dashboard/ClientDashboardClient.tsx
"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useLanguage } from "@/components/public/LanguageProvider";

type TabKey = "orders" | "courses" | "notifications" | "settings";

function isValidPhoneClient(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-()]/g, "");
  return (
    /^(\+?251|0)?[79]\d{8}$/.test(cleaned) || /^\+?\d{8,15}$/.test(cleaned)
  );
}

function compressAvatarDataUrl(file: File, maxSize = 240): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image"));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not available"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL("image/jpeg", 0.72);
        resolve(compressed);
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

export default function ClientDashboardClient({
  customer,
  orders,
  courses,
  enrollments,
}: {
  customer: any;
  orders: any[];
  courses: any[];
  enrollments: any[];
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const isAm = lang === "am";

  const [activeTab, setActiveTab] = useState<TabKey>("orders");

  // Settings / Profile state (Locked by default until "Edit Profile" is clicked)
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(customer.fullName || "");
  const [phone, setPhone] = useState(customer.phone || "");
  const [city, setCity] = useState(customer.city || "");
  const [address, setAddress] = useState(customer.address || "");
  const [avatarUrl, setAvatarUrl] = useState(customer.avatarUrl || "");
  const [about, setAbout] = useState(customer.about || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const approvedOrders = orders.filter((o) =>
    ["approved", "verified", "paid", "completed"].includes(
      String(o.status || "").toLowerCase()
    )
  );
  const pendingOrders = orders.filter(
    (o) =>
      ![
        "approved",
        "verified",
        "paid",
        "completed",
        "rejected",
        "cancelled",
        "failed",
      ].includes(String(o.status || "").toLowerCase())
  );

  // Client notifications: payment approval, rejection, pending verification, training updates
  const notifications = [
    ...orders.map((o) => {
      const st = String(o.status || "Pending").toLowerCase();
      const isApproved = ["approved", "verified", "paid", "completed"].includes(
        st
      );
      const isRejected = ["rejected", "cancelled", "failed"].includes(st);

      return {
        id: `ord-${o.id}`,
        title: isApproved
          ? isAm
            ? `✅ ክፍያዎ በተሳካ ሁኔታ ተረጋግጧል (Approved) — ${o.itemName}`
            : `✅ Payment Approved & Verified — ${o.itemName}`
          : isRejected
          ? isAm
            ? `❌ ክፍያ/ኦርደር አልጸደቀም (Rejected) — ${o.itemName}`
            : `❌ Payment / Order Rejected — ${o.itemName}`
          : isAm
          ? `⏳ ክፍያዎ በማረጋገጥ ላይ ነው (Pending) — ${o.itemName}`
          : `⏳ Payment Pending Verification — ${o.itemName}`,
        body: isApproved
          ? isAm
            ? "ክፍያዎ ተረጋግጧል፤ ከ 'ኦርደሮች እና ዳውንሎድ' ክፍል ፋይልዎን ማውረድ ይችላሉ።"
            : "Your payment has been approved. You can now download your file from Orders & Downloads."
          : isRejected
          ? o.notes ||
            (isAm
              ? "እባክዎ ደረሰኝዎን ያረጋግጡ ወይም ያነጋግሩን።"
              : "Please check your receipt or contact support.")
          : isAm
          ? "የክፍያ ደረሰኝዎ ደርሶናል፤ ክፍያው ሲረጋገጥ ወዲያውኑ አፕሮቭ ተደርገዋል የሚል ማሳወቂያ ይደርስዎታል።"
          : "Your receipt is under review. You will be notified as soon as payment is approved.",
        date: o.date || "",
      };
    }),
    ...enrollments.map((en) => ({
      id: `trn-${en.id}`,
      title: isAm
        ? `🎓 የስልጠና መረጃ: ${en.courseName}`
        : `🎓 Training Update: ${en.courseName}`,
      body:
        en.notes ||
        (isAm
          ? `የምዝገባ ሁኔታ: ${en.status} · ክፍያ: ${en.paymentStatus}${
              en.feePaid > 0
                ? ` (${Number(en.feePaid).toLocaleString()} ETB)`
                : ""
            }${en.schedule ? ` · መርሃ ግብር: ${en.schedule}` : ""}`
          : `Enrollment status: ${en.status} · Payment: ${en.paymentStatus}${
              en.feePaid > 0
                ? ` (${Number(en.feePaid).toLocaleString()} ETB)`
                : ""
            }${en.schedule ? ` · Schedule: ${en.schedule}` : ""}`),
      date: en.date || "",
    })),
  ];

  function handleStartEditing() {
    setMessage("");
    setIsEditing(true);
  }

  function handleCancelEditing() {
    setFullName(customer.fullName || "");
    setPhone(customer.phone || "");
    setCity(customer.city || "");
    setAddress(customer.address || "");
    setAvatarUrl(customer.avatarUrl || "");
    setAbout(customer.about || "");
    setIsEditing(false);
    setMessage("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleAvatarFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!isEditing) return;
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setMessage(
        isAm
          ? "❌ የፎቶ መጠን ከ 3MB ማለፍ የለበትም።"
          : "❌ Photo size must be 3MB or less."
      );
      return;
    }

    try {
      const compactDataUrl = await compressAvatarDataUrl(file, 240);
      if (compactDataUrl.length > 45000) {
        setMessage(
          isAm
            ? "❌ ፎቶው በጣም ዝርዝር ስለሆነ በትንሹ መቀመጥ አልቻለም፤ ሌላ ፎቶ ይምረጡ።"
            : "❌ Image could not be compressed small enough. Choose another photo."
        );
        return;
      }
      setAvatarUrl(compactDataUrl);
      setMessage(
        isAm
          ? "✅ አዲስ የፕሮፋይል ፎቶ ተመርጧል፤ ለማስቀመጥ 'ለውጦችን አስቀምጥ' ይጫኑ።"
          : "✅ New profile photo selected. Click 'Save Changes' to apply."
      );
    } catch {
      setMessage(
        isAm ? "❌ ፎቶውን ማዘጋጀት አልተሳካም።" : "❌ Failed to process photo."
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!isEditing) return;
    setMessage("");

    if (!fullName.trim()) {
      setMessage(isAm ? "❌ ሙሉ ስም ግዴታ ነው።" : "❌ Full name is required.");
      return;
    }

    if (!phone.trim() || !isValidPhoneClient(phone)) {
      setMessage(
        isAm
          ? "❌ እባክዎ ትክክለኛ የስልክ ቁጥር ያስገቡ (ለምሳሌ 0912345678 ወይም +251912345678)።"
          : "❌ Please enter a valid phone number (e.g. 0912345678 or +251912345678)."
      );
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/client/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          city: city.trim(),
          address: address.trim(),
          avatarUrl,
          about: about.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(
          `❌ ${data.error || (isAm ? "ማስቀመጥ አልተሳካም" : "Update failed")}`
        );
      } else {
        setMessage(
          isAm
            ? "✅ የግል መረጃዎ በተሳካ ሁኔታ ተቀምጧል!"
            : "✅ Profile settings saved successfully!"
        );
        setIsEditing(false);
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
    if (["approved", "verified", "paid", "completed", "enrolled"].includes(s)) {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          ✅ {isAm ? "ተረጋግጧል (Approved)" : status}
        </span>
      );
    }
    if (["rejected", "cancelled", "failed"].includes(s)) {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200">
          ❌ {isAm ? "ተሰርዟል (Rejected)" : "Rejected"}
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
        ⏳ {isAm ? "በመጠባበቅ ላይ (Pending)" : "Pending"}
      </span>
    );
  }

  const initials = (fullName || customer.email || "U")
    .trim()
    .charAt(0)
    .toUpperCase();

  const inputClass = isEditing
    ? "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:ring-2 focus:ring-sky-500 outline-none"
    : "w-full rounded-xl border border-slate-200 bg-slate-100/80 px-3.5 py-2.5 text-sm text-slate-600 cursor-not-allowed outline-none";

  return (
    <main className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Welcome Banner with Profile Photo */}
        <div className="bg-gradient-to-r from-sky-700 via-blue-700 to-sky-800 text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center overflow-hidden shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-2xl font-extrabold text-white">
                  {initials}
                </span>
              )}
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-sky-200 font-semibold">
                Client ID: {customer.customerId}
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold mt-0.5">
                {isAm
                  ? `እንኳን ደህና መጡ፣ ${fullName}!`
                  : `Welcome back, ${fullName}!`}
              </h1>
              <p className="text-sm text-sky-100 mt-0.5">
                {customer.email} {phone ? `· ${phone}` : ""}
              </p>
              {about && (
                <p className="text-xs text-sky-100/90 mt-1 line-clamp-1">
                  “{about}”
                </p>
              )}
            </div>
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
            <p className="text-2xl font-extrabold text-slate-900 mt-1">
              {orders.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">
              {isAm ? "ጸድቋል / ዳውንሎድ" : "Approved / Download"}
            </p>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1">
              {approvedOrders.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">
              {isAm ? "በመጠባበቅ ላይ" : "Pending Payment"}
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
            📦 {isAm ? "ኦርደሮች እና ዳውንሎድ" : "Orders & Downloads"} (
            {orders.length})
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
            🎓 {isAm ? "ትምህርት እና ስልጠና" : "My Courses & Training"} (
            {enrollments.length})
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
            onClick={() => {
              setActiveTab("settings");
              setIsEditing(false);
              setMessage("");
            }}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ml-auto ${
              activeTab === "settings"
                ? "bg-slate-900 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            ⚙️ {isAm ? "ሴቲንግ" : "Settings"}
          </button>
        </div>

        {/* TAB 1: ORDERS, RECEIPTS & DOWNLOADS */}
        {activeTab === "orders" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-slate-900">
                📦{" "}
                {isAm
                  ? "የእኔ ኦርደሮች፣ ደረሰኞች እና ዳውንሎዶች"
                  : "My Orders, Receipts & Downloads"}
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
                  const st = String(order.status || "").toLowerCase();
                  const isApproved = [
                    "approved",
                    "verified",
                    "paid",
                    "completed",
                  ].includes(st);
                  const isRejected = ["rejected", "cancelled", "failed"].includes(
                    st
                  );

                  return (
                    <div
                      key={order.id}
                      className="rounded-xl border border-slate-200 p-4 space-y-3 hover:border-sky-300 transition"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
                          <h3 className="font-bold text-slate-900">
                            {order.itemName}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {Number(order.amount || 0).toLocaleString()} ETB
                            {order.paymentReference
                              ? ` · Ref: ${order.paymentReference}`
                              : ""}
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
                          ) : isRejected ? (
                            <span className="text-xs text-red-700 font-semibold">
                              {isAm
                                ? "ኦርደሩ አልጸደቀም (Rejected)"
                                : "Order Rejected"}
                            </span>
                          ) : (
                            <span className="text-xs text-amber-700 font-semibold">
                              {isAm
                                ? "ክፍያው ሲጸድቅ ዳውንሎድ ይከፈታል"
                                : "Download unlocks after approval"}
                            </span>
                          )}
                        </div>
                      </div>

                      {isApproved &&
                        typeof order.downloadLimit === "number" &&
                        order.downloadLimit > 0 && (
                          <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center justify-between">
                            <span>
                              ✅{" "}
                              {isAm
                                ? "ፋይሉ ለማውረድ ዝግጁ ነው"
                                : "File ready for download"}
                            </span>
                            <span className="font-bold">
                              Downloads: {order.downloadCount ?? 0} /{" "}
                              {order.downloadLimit}
                            </span>
                          </div>
                        )}

                      {isRejected && (
                        <div className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                          ❌{" "}
                          {order.notes
                            ? `${isAm ? "ምክንያት" : "Reason"}: ${order.notes}`
                            : isAm
                            ? "ክፍያዎ ውድቅ ተደርጓል (Rejected)። እባክዎ የክፍያ መረጃዎን ያረጋግጡ።"
                            : "Your order was rejected. Please verify your payment details."}
                        </div>
                      )}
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
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900">
                🎓{" "}
                {isAm
                  ? "የተመዘገብኩባቸው ስልጠናዎች እና የክፍያ ሁኔታ"
                  : "My Enrolled Training & Payment Status"}{" "}
                ({enrollments.length})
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
                      className="rounded-xl border border-sky-200 bg-sky-50/40 p-4 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-bold text-slate-900">
                            {en.courseName}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {isAm ? "የምዝገባ ሁኔታ" : "Enrollment"}:{" "}
                            <span className="font-bold text-slate-800">
                              {en.status}
                            </span>
                          </p>
                        </div>
                        {renderStatusBadge(en.paymentStatus)}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200">
                        <span>
                          💳 {isAm ? "የተከፈለ መጠን" : "Paid Amount"}:{" "}
                          <strong>
                            {Number(en.feePaid || 0).toLocaleString()} ETB
                          </strong>
                        </span>
                        <span>
                          📌 {isAm ? "ክፍያ" : "Payment"}:{" "}
                          <strong>{en.paymentStatus || "Pending"}</strong>
                        </span>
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

            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900">
                📚 {isAm ? "ያሉ የትምህርት ኮርሶች" : "Available Courses"} (
                {courses.length})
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
                        {isAm
                          ? course.titleAm || course.titleEn
                          : course.titleEn || course.titleAm}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                        {isAm
                          ? course.descriptionAm || course.descriptionEn
                          : course.descriptionEn || course.descriptionAm}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-500">
                        ⏱{" "}
                        {isAm
                          ? course.durationAm || course.durationEn
                          : course.durationEn || course.durationAm}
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

        {/* TAB 3: CLIENT NOTIFICATIONS ONLY */}
        {activeTab === "notifications" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900">
              🔔{" "}
              {isAm
                ? "የክፍያ እና የአካውንት ማሳወቂያዎች"
                : "Payment & Account Notifications"}
            </h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                {isAm
                  ? "በአሁኑ ሰዓት አዲስ ማሳወቂያ የለም።"
                  : "No notifications at the moment."}
              </p>
            ) : (
              <div className="space-y-3">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-slate-200 p-4 bg-slate-50/70 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900">
                        {n.title}
                      </h3>
                      {n.date && (
                        <span className="text-[11px] text-slate-400">
                          {n.date}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">{n.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SETTINGS (Locked by default until "Edit Profile" is clicked) */}
        {activeTab === "settings" && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm max-w-2xl space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  ⚙️ {isAm ? "ሴቲንግ እና ፕሮፋይል" : "Settings & Profile"}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isEditing
                    ? isAm
                      ? "አሁን የኤዲት ሁነታ ክፍት ነው፤ መረጃዎን አዘምነው 'ለውጦችን አስቀምጥ' ይጫኑ።"
                      : "Editing unlocked. Update your details and click Save Changes."
                    : isAm
                    ? "በስህተት እንዳይቀየር ተቆልፏል፤ ለማስተካከል 'Edit Profile' ይጫኑ።"
                    : "Locked to prevent accidental changes. Click Edit Profile to modify."}
                </p>
              </div>

              {!isEditing ? (
                <button
                  type="button"
                  onClick={handleStartEditing}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition shrink-0"
                >
                  ✏️ {isAm ? "Edit Profile" : "Edit Profile"}
                </button>
              ) : (
                <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold">
                  🔓 {isAm ? "Editing Active" : "Editing Active"}
                </span>
              )}
            </div>

            {/* Profile Photo Card */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="w-20 h-20 rounded-2xl bg-sky-100 border border-sky-200 flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName || "Profile"}
                    className="w-full h-full object-cover"
                    onError={() => setAvatarUrl("")}
                  />
                ) : (
                  <span className="text-3xl font-extrabold text-sky-700">
                    {initials}
                  </span>
                )}
              </div>

              <div className="flex-1 space-y-2">
                <p className="text-xs font-extrabold text-slate-800">
                  🖼️ {isAm ? "የፕሮፋይል ፎቶ (Profile Photo)" : "Profile Photo"}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={!isEditing}
                    onChange={handleAvatarFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={!isEditing}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    📷 {isAm ? "ፎቶ ምረጥ / ቀይር" : "Choose / Change Photo"}
                  </button>
                  {avatarUrl && (
                    <button
                      type="button"
                      disabled={!isEditing}
                      onClick={() => setAvatarUrl("")}
                      className="px-3 py-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 text-xs font-bold transition disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {isAm ? "ፎቶ አጥፋ" : "Remove"}
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  {isAm
                    ? "JPG, PNG ወይም WebP ፎቶ ይምረጡ (በራሱ ተመጥኖ ይቀመጣል)"
                    : "Choose a JPG, PNG, or WebP photo (automatically resized)"}
                </p>
              </div>
            </div>

            {/* Required Full Name & Valid Phone */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAm ? "ሙሉ ስም *" : "Full Name *"}
                </label>
                <input
                  type="text"
                  required
                  disabled={!isEditing}
                  readOnly={!isEditing}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={isAm ? "ሙሉ ስምዎን ያስገቡ" : "Enter full name"}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAm ? "ስልክ ቁጥር *" : "Phone Number *"}
                </label>
                <input
                  type="tel"
                  required
                  disabled={!isEditing}
                  readOnly={!isEditing}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={
                    isAm ? "0912345678 ወይም +2519..." : "0912345678 or +2519..."
                  }
                  className={inputClass}
                />
              </div>
            </div>

            {/* Email (Always Read-only) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isAm ? "ኢሜይል (አይቀየርም)" : "Email Address"}
              </label>
              <input
                type="email"
                value={customer.email}
                disabled
                readOnly
                className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed"
              />
            </div>

            {/* City & Address */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAm ? "ከተማ" : "City"}
                </label>
                <input
                  type="text"
                  disabled={!isEditing}
                  readOnly={!isEditing}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder={
                    isAm ? "ለምሳሌ፡ ቻግኒ / አዲስ አበባ" : "e.g. Chagni / Addis Ababa"
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAm ? "አድራሻ" : "Address"}
                </label>
                <input
                  type="text"
                  disabled={!isEditing}
                  readOnly={!isEditing}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={isAm ? "ቀበሌ / ሰፈር" : "Kebele / Street"}
                  className={inputClass}
                />
              </div>
            </div>

            {/* About / Bio */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isAm ? "ስለ እኔ / አጭር መግለጫ" : "About / Bio"}
              </label>
              <textarea
                rows={3}
                disabled={!isEditing}
                readOnly={!isEditing}
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                placeholder={
                  isAm
                    ? "ስለራስዎ ወይም ስለ ስራዎ የተወሰነ ነገር እዚህ ይጻፉ..."
                    : "Write a short note about yourself..."
                }
                className={inputClass}
              />
            </div>

            {message && (
              <p
                className={`text-xs font-semibold p-3 rounded-xl border ${
                  message.startsWith("✅")
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-red-50 text-red-800 border-red-200"
                }`}
              >
                {message}
              </p>
            )}

            {isEditing && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold transition disabled:opacity-50"
                >
                  {saving
                    ? isAm
                      ? "በማስቀመጥ ላይ..."
                      : "Saving..."
                    : isAm
                    ? "💾 ለውጦችን አስቀምጥ"
                    : "💾 Save Changes"}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleCancelEditing}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold transition disabled:opacity-50"
                >
                  {isAm ? "ሰርዝ (Cancel)" : "Cancel"}
                </button>
              </div>
            )}
          </form>
        )}
      </div>
    </main>
  );
}
