// src/app/client/dashboard/ClientDashboardClient.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useLanguage } from "@/components/public/LanguageProvider";

type TabKey =
  | "orders"
  | "courses"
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
  const [bankName, setBankName] = useState(customer.bankName || "");
  const [accountName, setAccountName] = useState(
    customer.accountName || customer.fullName || ""
  );
  const [accountNumber, setAccountNumber] = useState(
    customer.accountNumber || ""
  );

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Instructor Application & Revenue Portal state
  const [instructorProfile, setInstructorProfile] = useState<any>(null);
  const [instructorStudents, setInstructorStudents] = useState<any[]>([]);
  const [applyForm, setApplyForm] = useState({
    fullName: customer.fullName || "",
    phone: customer.phone || "",
    specialization: "",
    revenueShareMode: "independent_50_50" as "internal" | "independent_50_50",
    assignedCourseIds: [] as string[],
  });
  const [submittingInstructor, setSubmittingInstructor] = useState(false);

  async function loadInstructorPortal() {
    try {
      const res = await fetch("/api/courses/instructor-portal", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok && data?.instructor) {
        setInstructorProfile(data.instructor);
        setInstructorStudents(
          Array.isArray(data.students) ? data.students : []
        );
        if (data.instructor.bankName) setBankName(data.instructor.bankName);
        if (data.instructor.accountName)
          setAccountName(data.instructor.accountName);
        if (data.instructor.accountNumber)
          setAccountNumber(data.instructor.accountNumber);
      }
    } catch {}
  }

  useEffect(() => {
    loadInstructorPortal();
  }, []);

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
    setBankName(instructorProfile?.bankName || customer.bankName || "");
    setAccountName(
      instructorProfile?.accountName ||
        customer.accountName ||
        customer.fullName ||
        ""
    );
    setAccountNumber(
      instructorProfile?.accountNumber || customer.accountNumber || ""
    );
    setIsEditing(false);
    setMessage("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleAvatarFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!isEditing) return;
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setMessage(
        isAm
          ? "❌ የፎቶ መጠን ከ 5MB ማለፍ የለበትም።"
          : "❌ Photo size must be 5MB or less."
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setUploadingAvatar(true);
    setMessage(
      isAm ? "⏳ ፎቶ በመጫን ላይ..." : "⏳ Uploading profile photo..."
    );

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/client/avatar", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok || !data.url) {
        setMessage(
          `❌ ${
            data.error ||
            (isAm ? "ፎቶውን መጫን አልተሳካም።" : "Failed to upload photo.")
          }`
        );
      } else {
        setAvatarUrl(data.url);
        setMessage(
          isAm
            ? "✅ ፎቶው ተጭኗል፤ ለማስቀመጥ 'ለውጦችን አስቀምጥ' ይጫኑ።"
            : "✅ Photo uploaded. Click 'Save Changes' to save to your profile."
        );
      }
    } catch {
      setMessage(
        isAm
          ? "❌ ፎቶውን በመጫን ላይ የኔትወርክ ችግር አጋጥሟል።"
          : "❌ Network error while uploading photo."
      );
    } finally {
      setUploadingAvatar(false);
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
          avatarUrl: avatarUrl.trim(),
          about: about.trim(),
          bankName: bankName.trim(),
          accountName: accountName.trim(),
          accountNumber: accountNumber.trim(),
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
            ? "✅ የግል መረጃዎ እና የባንክ መረጃዎ በተሳካ ሁኔታ ተቀምጧል!"
            : "✅ Profile and bank settings saved successfully!"
        );
        setIsEditing(false);
        await loadInstructorPortal();
        router.refresh();
      }
    } catch {
      setMessage(isAm ? "❌ የኔትወርክ ችግር" : "❌ Network error");
    } finally {
      setSaving(false);
    }
  }

  async function handleInstructorApplication(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingInstructor(true);
    setMessage("");
    try {
      const res = await fetch("/api/courses/instructor-portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "apply",
          fullName: applyForm.fullName.trim() || fullName.trim(),
          phone: applyForm.phone.trim() || phone.trim(),
          photoUrl: avatarUrl.trim(),
          specialization: applyForm.specialization.trim(),
          revenueShareMode: applyForm.revenueShareMode,
          assignedCourseIds: applyForm.assignedCourseIds,
          bankName: bankName.trim(),
          accountName: accountName.trim(),
          accountNumber: accountNumber.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setMessage(
          `❌ ${
            data.error ||
            (isAm ? "ማመልከት አልተሳካም" : "Failed to submit application")
          }`
        );
      } else {
        setMessage(
          isAm
            ? "✅ የአሰልጣኝነት ማመልከቻዎ በስኬት ተልኳል! በአድሚን ሲጸድቅ የ50% የገቢ ክትትል ዳሽቦርድ ይከፈታል።"
            : "✅ Instructor application submitted! Once approved by admin, your 50% revenue dashboard activates."
        );
        await loadInstructorPortal();
      }
    } catch {
      setMessage(isAm ? "❌ የኔትወርክ ችግር" : "❌ Network error");
    } finally {
      setSubmittingInstructor(false);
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
        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-sky-50 text-blue-800 border border-sky-200">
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
    ? "w-full rounded-xl border border-sky-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:ring-2 focus:ring-blue-600 outline-none"
    : "w-full rounded-xl border border-slate-200 bg-slate-100/80 px-3.5 py-2.5 text-sm text-slate-600 cursor-not-allowed outline-none";

  const isApprovedInstructor =
    instructorProfile &&
    ["active", "approved"].includes(
      String(instructorProfile.status || "").toLowerCase()
    );
  const is5050Instructor =
    instructorProfile?.revenueShareMode === "independent_50_50";
  const earnedBirr = Number(instructorProfile?.balanceEarned || 0);
  const withdrawnBirr = Number(instructorProfile?.balanceWithdrawn || 0);
  const availableBirr = Math.max(0, earnedBirr - withdrawnBirr);

  return (
    <main className="bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Blue Brand Header Inside Main Website */}
        <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-sky-700 text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/15 border border-sky-300/40 flex items-center justify-center overflow-hidden shrink-0">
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
            <Link
              href="/courses"
              className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold transition"
            >
              🎓 {isAm ? "ስልጠና ይመዝገቡ" : "Enroll Course"}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-xl bg-blue-950/70 hover:bg-blue-950 text-white text-xs font-bold border border-sky-300/30 transition"
            >
              {isAm ? "ውጣ" : "Logout"}
            </button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl border border-sky-100 p-4 shadow-2xs">
            <p className="text-xs font-semibold text-slate-500">
              {isAm ? "ጠቅላላ ኦርደሮች" : "Total Orders"}
            </p>
            <p className="text-2xl font-extrabold text-blue-950 mt-1">
              {orders.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-sky-100 p-4 shadow-2xs">
            <p className="text-xs font-semibold text-slate-500">
              {isAm ? "ጸድቋል / ዳውንሎድ" : "Approved / Download"}
            </p>
            <p className="text-2xl font-extrabold text-blue-700 mt-1">
              {approvedOrders.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-sky-100 p-4 shadow-2xs">
            <p className="text-xs font-semibold text-slate-500">
              {isAm ? "በመጠባበቅ ላይ" : "Pending Payment"}
            </p>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">
              {pendingOrders.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-sky-100 p-4 shadow-2xs">
            <p className="text-xs font-semibold text-slate-500">
              {isAm ? "የተመዘገቡ ኮርሶች" : "Enrolled Courses"}
            </p>
            <p className="text-2xl font-extrabold text-sky-600 mt-1">
              {enrollments.length}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-sky-100 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === "orders"
                ? "bg-blue-600 text-white shadow-2xs"
                : "text-slate-600 hover:bg-sky-50"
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
                ? "bg-blue-600 text-white shadow-2xs"
                : "text-slate-600 hover:bg-sky-50"
            }`}
          >
            🎓 {isAm ? "ትምህርት፣ ክፍያ & ሰርትፊኬት" : "Courses, Fees & Certs"} (
            {enrollments.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("instructor")}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === "instructor"
                ? "bg-blue-600 text-white shadow-2xs"
                : "text-slate-600 hover:bg-sky-50"
            }`}
          >
            👨‍🏫{" "}
            {isApprovedInstructor
              ? isAm
                ? "የአሰልጣኝ & 50% ገቢ"
                : "Instructor & 50% Share"
              : isAm
              ? "ለአሰልጣኝነት አመልክት"
              : "Apply as Instructor"}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("notifications")}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === "notifications"
                ? "bg-blue-600 text-white shadow-2xs"
                : "text-slate-600 hover:bg-sky-50"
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
                ? "bg-blue-900 text-white shadow-2xs"
                : "text-slate-600 hover:bg-sky-50"
            }`}
          >
            ⚙️ {isAm ? "ሴቲንግ & ባንክ" : "Settings & Bank"}
          </button>
        </div>

        {/* TAB 1: ORDERS, RECEIPTS & DOWNLOADS */}
        {activeTab === "orders" && (
          <div className="bg-white rounded-2xl border border-sky-100 p-5 sm:p-6 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-blue-950">
                📦{" "}
                {isAm
                  ? "የእኔ ኦርደሮች፣ ደረሰኞች እና ዳውንሎዶች"
                  : "My Orders, Receipts & Downloads"}
              </h2>
              <div className="flex gap-3 text-xs font-bold">
                <Link href="/store" className="text-blue-700 hover:underline">
                  + {isAm ? "ፊዚካል እቃ" : "Physical Store"}
                </Link>
                <Link
                  href="/store/digital"
                  className="text-sky-700 hover:underline"
                >
                  + {isAm ? "ዲጂታል እቃ" : "Digital Store"}
                </Link>
              </div>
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
                  className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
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
                      className="rounded-xl border border-sky-100 p-4 space-y-3 hover:border-sky-300 transition"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-mono text-slate-400">
                              #{order.id}
                            </span>
                            {renderStatusBadge(order.status)}
                            <span className="text-xs px-2 py-0.5 rounded bg-sky-50 text-blue-800 font-semibold">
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
                              className="px-3 py-2 rounded-lg border border-sky-200 text-blue-900 hover:bg-sky-50 text-xs font-bold"
                            >
                              🧾 {isAm ? "ደረሰኝ እይ" : "View Receipt"}
                            </a>
                          )}

                          {isApproved && order.downloadUrl ? (
                            <a
                              href={order.downloadUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-2xs"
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
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: COURSES, TRAINING FEES & CERTIFICATES */}
        {activeTab === "courses" && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-sky-100 p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-blue-950">
                  🎓{" "}
                  {isAm
                    ? "የተመዘገብኩባቸው ስልጠናዎች፣ ክፍያ እና ሰርትፊኬት"
                    : "My Enrolled Training, Fees & Certificates"}{" "}
                  ({enrollments.length})
                </h2>
                <Link
                  href="/courses"
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                >
                  + {isAm ? "ለስልጠና ይመዝገቡ" : "Enroll in a Course"}
                </Link>
              </div>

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

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-sky-100">
                        <span>
                          💳 {isAm ? "የተከፈለ የስልጠና ክፍያ" : "Training Fee Paid"}:{" "}
                          <strong>
                            {Number(en.feePaid || 0).toLocaleString()} ETB
                          </strong>
                        </span>
                        <span>
                          📌 {isAm ? "ክፍያ" : "Payment"}:{" "}
                          <strong>{en.paymentStatus || "Pending"}</strong>
                        </span>
                      </div>

                      {en.certificateUrl && (
                        <div>
                          <a
                            href={en.certificateUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
                          >
                            🏆{" "}
                            {isAm
                              ? "የሰርትፊኬት ፋይል ያውርዱ / ይመልከቱ"
                              : "View / Download Certificate"}
                          </a>
                        </div>
                      )}

                      {en.schedule && (
                        <p className="text-xs text-slate-600">
                          📅 {isAm ? "መርሃ ግብር" : "Schedule"}: {en.schedule}
                        </p>
                      )}
                      {en.notes && (
                        <p className="text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-sky-100">
                          💬 {en.notes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-sky-100 p-5 sm:p-6 shadow-2xs space-y-4">
              <h2 className="text-lg font-extrabold text-blue-950">
                📚 {isAm ? "ያሉ የትምህርት ኮርሶች" : "Available Courses"} (
                {courses.length})
              </h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {courses.map((course) => (
                  <div
                    key={course.courseId || course.titleEn}
                    className="rounded-xl border border-sky-100 p-4 flex flex-col justify-between hover:border-blue-400 transition"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-2xl">{course.icon || "🎓"}</span>
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-sky-50 text-blue-800">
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
                      <Link
                        href="/courses"
                        className="text-xs font-bold text-blue-700 hover:underline"
                      >
                        {isAm ? "ተመዝገብ →" : "Enroll →"}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: INSTRUCTOR APPLICATION & 50% REVENUE DASHBOARD */}
        {activeTab === "instructor" && (
          <div className="bg-white rounded-2xl border border-sky-100 p-5 sm:p-6 shadow-2xs space-y-5">
            {isApprovedInstructor ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-extrabold text-blue-950">
                      👨‍🏫{" "}
                      {isAm
                        ? "የአሰልጣኝ ዳሽቦርድ እና የገቢ ክትትል"
                        : "Instructor Dashboard & Revenue Tracker"}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {is5050Instructor
                        ? isAm
                          ? "50% የገቢ ድርሻ (50/50 Revenue Share) — ከ 0 Birr ይጀምራል"
                          : "50% Revenue Share (50/50) — Starts at 0 Birr"
                        : "Internal Instructor"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("settings")}
                    className="px-3.5 py-2 rounded-xl bg-sky-50 text-blue-800 border border-sky-200 text-xs font-bold"
                  >
                    🏦 {isAm ? "የባንክ አካውንት አስተካክል" : "Update Bank Account"}
                  </button>
                </div>

                <div className="grid sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200">
                    <span className="text-slate-500 block">
                      {isAm
                        ? "የአሁኑ ቀሪ ገቢ (50% Share)"
                        : "Available Balance (50% Share)"}
                    </span>
                    <strong className="text-2xl font-extrabold text-blue-900">
                      {availableBirr.toLocaleString()} Birr
                    </strong>
                  </div>
                  <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200">
                    <span className="text-slate-500 block">
                      {isAm ? "ጠቅላላ የተገኘ ገቢ" : "Total Earned Share"}
                    </span>
                    <strong className="text-2xl font-extrabold text-sky-800">
                      {earnedBirr.toLocaleString()} Birr
                    </strong>
                  </div>
                  <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200">
                    <span className="text-slate-500 block">
                      {isAm ? "የተከፈለ / የወጣ" : "Paid / Withdrawn"}
                    </span>
                    <strong className="text-2xl font-extrabold text-slate-800">
                      {withdrawnBirr.toLocaleString()} Birr
                    </strong>
                  </div>
                </div>

                <div className="text-xs text-slate-600">
                  {isAm
                    ? `የተመደቡ ሰልጣኞች: ${instructorStudents.length}`
                    : `Assigned Students: ${instructorStudents.length}`}
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleInstructorApplication}
                className="max-w-2xl space-y-4 text-xs"
              >
                <div>
                  <h2 className="text-lg font-extrabold text-blue-950">
                    👨‍🏫{" "}
                    {isAm
                      ? "ከዚሁ ዳሽቦርድ ለአሰልጣኝነት ያመልክቱ"
                      : "Apply to Become an Instructor"}
                  </h2>
                  <p className="text-slate-500 mt-0.5">
                    {isAm
                      ? "የ50% የገቢ ድርሻ መርጠው ሲመዘገቡ የገቢ ክትትል ዳሽቦርድዎ ከ 0 Birr ይጀምራል።"
                      : "Select 50% revenue share to track your earnings starting at 0 Birr."}
                  </p>
                </div>

                {instructorProfile && (
                  <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-blue-950 font-semibold">
                    ⏳ {isAm ? "የማመልከቻ ሁኔታ" : "Application Status"}:{" "}
                    <strong>{instructorProfile.status}</strong> ·{" "}
                    <strong>{availableBirr.toLocaleString()} Birr</strong>
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold block mb-1">
                      {isAm ? "ሙሉ ስም *" : "Full Name *"}
                    </label>
                    <input
                      required
                      value={applyForm.fullName}
                      onChange={(e) =>
                        setApplyForm({ ...applyForm, fullName: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">
                      {isAm ? "ስልክ ቁጥር *" : "Phone Number *"}
                    </label>
                    <input
                      required
                      value={applyForm.phone}
                      onChange={(e) =>
                        setApplyForm({ ...applyForm, phone: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">
                      {isAm ? "ስፔሻላይዜሽን / ሙያ *" : "Specialization *"}
                    </label>
                    <input
                      required
                      value={applyForm.specialization}
                      onChange={(e) =>
                        setApplyForm({
                          ...applyForm,
                          specialization: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">
                      {isAm ? "የገቢ ድርሻ ምርጫ" : "Revenue Share Mode"}
                    </label>
                    <select
                      value={applyForm.revenueShareMode}
                      onChange={(e) =>
                        setApplyForm({
                          ...applyForm,
                          revenueShareMode: e.target.value as any,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                    >
                      <option value="independent_50_50">
                        50% የገቢ ድርሻ (50/50 Share — 0 Birr)
                      </option>
                      <option value="internal">
                        {isAm ? "የተቋም አሰልጣኝ (Internal)" : "Internal"}
                      </option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingInstructor}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold"
                >
                  {submittingInstructor
                    ? isAm
                      ? "በመላክ ላይ..."
                      : "Submitting..."
                    : isAm
                    ? "📨 የአሰልጣኝነት ማመልከቻ አስገባ"
                    : "📨 Submit Instructor Application"}
                </button>
              </form>
            )}
          </div>
        )}

        {/* TAB 4: CLIENT NOTIFICATIONS ONLY */}
        {activeTab === "notifications" && (
          <div className="bg-white rounded-2xl border border-sky-100 p-5 sm:p-6 shadow-2xs space-y-4">
            <h2 className="text-lg font-extrabold text-blue-950">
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
                    className="rounded-xl border border-sky-100 p-4 bg-sky-50/40 space-y-1"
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

        {/* TAB 5: SETTINGS (Profile Photo Upload, Address, Bank Name, Account Name & Account Number) */}
        {activeTab === "settings" && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-2xl border border-sky-100 p-5 sm:p-6 shadow-2xs max-w-2xl space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-blue-950">
                  ⚙️{" "}
                  {isAm
                    ? "ሴቲንግ፣ ፕሮፋይል እና የባንክ መረጃ"
                    : "Settings, Profile & Bank Details"}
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
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-2xs transition shrink-0"
                >
                  ✏️ {isAm ? "Edit Profile" : "Edit Profile"}
                </button>
              ) : (
                <span className="px-3 py-1 rounded-full bg-sky-50 text-blue-800 border border-sky-200 text-xs font-bold">
                  🔓 {isAm ? "Editing Active" : "Editing Active"}
                </span>
              )}
            </div>

            {/* Profile Photo File Upload Card */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-2xl bg-sky-50/50 border border-sky-100">
              <div className="w-20 h-20 rounded-2xl bg-sky-100 border border-sky-200 flex items-center justify-center overflow-hidden shrink-0">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName || "Profile"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-3xl font-extrabold text-blue-700">
                    {initials}
                  </span>
                )}
              </div>

              <div className="flex-1 space-y-2">
                <p className="text-sm font-bold text-slate-900">
                  {isAm ? "የፕሮፋይል ፎቶ Upload" : "Profile Photo Upload"}
                </p>
                <p className="text-xs text-slate-500">
                  {isAm
                    ? "JPG, PNG, WEBP ወይም GIF (ከ 5MB ያነሰ)።"
                    : "JPG, PNG, WEBP or GIF (max 5MB)."}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleAvatarFileChange}
                    disabled={!isEditing || uploadingAvatar || saving}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={!isEditing || uploadingAvatar || saving}
                    onClick={() => fileInputRef.current?.click()}
                    className={
                      isEditing
                        ? "px-3.5 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 text-xs font-bold transition disabled:opacity-50"
                        : "px-3.5 py-2 rounded-xl bg-slate-200 text-slate-500 text-xs font-bold cursor-not-allowed"
                    }
                  >
                    {uploadingAvatar
                      ? isAm
                        ? "⏳ በመጫን ላይ..."
                        : "⏳ Uploading..."
                      : isAm
                      ? "📷 ፎቶ ምረጥና Upload አድርግ"
                      : "📷 Choose & Upload Photo"}
                  </button>
                  {avatarUrl && (
                    <button
                      type="button"
                      disabled={!isEditing || uploadingAvatar || saving}
                      onClick={() => setAvatarUrl("")}
                      className={
                        isEditing
                          ? "px-3 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold transition"
                          : "px-3 py-2 rounded-xl border border-slate-200 text-slate-400 text-xs font-bold cursor-not-allowed"
                      }
                    >
                      {isAm ? "አስወግድ" : "Remove"}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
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
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAm ? "ስልክ ቁጥር *" : "Phone Number *"}
                </label>
                <input
                  type="tel"
                  required
                  disabled={!isEditing || saving}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0912345678"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAm ? "ከተማ" : "City"}
                </label>
                <input
                  type="text"
                  disabled={!isEditing || saving}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder={isAm ? "አዲስ አበባ" : "Addis Ababa"}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAm ? "አድራሻ" : "Address"}
                </label>
                <input
                  type="text"
                  disabled={!isEditing || saving}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={
                    isAm ? "ክፍለ ከተማ / ወረዳ / ቦታ" : "Sub-city / Woreda / Area"
                  }
                  className={inputClass}
                />
              </div>
            </div>

            {/* Bank Details Registration & Update */}
            <div className="p-4 rounded-2xl bg-sky-50/50 border border-sky-200 space-y-3">
              <p className="text-xs font-bold text-blue-950">
                🏦{" "}
                {isAm
                  ? "የባንክ መረጃ (Bank Name, Account Name & Account Number)"
                  : "Bank Account Details"}
              </p>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isAm ? "የባንክ ስም" : "Bank Name"}
                  </label>
                  <input
                    type="text"
                    disabled={!isEditing || saving}
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="CBE / Telebirr / Dashen"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isAm ? "የአካውንት ስም" : "Account Name"}
                  </label>
                  <input
                    type="text"
                    disabled={!isEditing || saving}
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder={isAm ? "የባንክ አካውንት ስም" : "Account Holder Name"}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isAm ? "የአካውንት ቁጥር" : "Account Number"}
                  </label>
                  <input
                    type="text"
                    disabled={!isEditing || saving}
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="1000..."
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isAm ? "አጭር መግለጫ / Bio" : "Short Bio / Note"}
              </label>
              <textarea
                rows={2}
                disabled={!isEditing || saving}
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                placeholder={
                  isAm
                    ? "ስለ እርስዎ አጭር ማስታወሻ..."
                    : "A short note about yourself..."
                }
                className={inputClass}
              />
            </div>

            {message && (
              <p className="text-xs font-bold text-blue-900 bg-sky-50 border border-sky-200 rounded-xl px-3.5 py-2.5">
                {message}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={!isEditing || saving || uploadingAvatar}
                className={
                  isEditing
                    ? "px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-2xs transition disabled:opacity-50"
                    : "px-6 py-2.5 rounded-xl bg-slate-200 text-slate-400 text-sm font-bold cursor-not-allowed"
                }
              >
                {saving
                  ? isAm
                    ? "በማስቀመጥ ላይ..."
                    : "Saving..."
                  : isAm
                  ? "ለውጦችን አስቀምጥ"
                  : "Save Changes"}
              </button>

              {isEditing && (
                <button
                  type="button"
                  disabled={saving || uploadingAvatar}
                  onClick={handleCancelEditing}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold transition"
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
