// src/app/client/dashboard/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LanguageProvider } from "@/components/public/LanguageProvider";
import PublicNav from "@/components/public/PublicNav";
import PublicFooter from "@/components/public/PublicFooter";
import StudentClassroomWorkspace from "@/components/courses/StudentClassroomWorkspace";
import InstructorTeachingWorkspace from "@/components/courses/InstructorTeachingWorkspace";

type Tab =
  | "overview"
  | "orders"
  | "digital"
  | "training"
  | "classroom"
  | "instructor"
  | "messages"
  | "settings";

interface AppNotification {
  id: string;
  title: string;
  titleEn: string;
  message: string;
  messageEn: string;
  isRead: boolean;
  link?: string;
  createdAt: string;
  type: string;
}

export default function ClientDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [client, setClient] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [digitalOrders, setDigitalOrders] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [instructorProfile, setInstructorProfile] = useState<any>(null);
  const [instructorStudents, setInstructorStudents] = useState<any[]>([]);

  const [tab, setTab] = useState<Tab>("overview");
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState<string>("");

  const [settingsForm, setSettingsForm] = useState({
    fullName: "",
    phone: "",
    city: "",
    address: "",
    photoUrl: "",
    bankName: "",
    accountName: "",
    accountNumber: "",
  });
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [notice, setNotice] = useState("");

  // ✅ አሰልጣኝ ስለመሆኑ
  const isRegisteredInstructor =
    instructorProfile &&
    ["active", "approved"].includes(
      String(instructorProfile.status || "").toLowerCase()
    );

  async function loadAllDashboardData() {
    setLoading(true);
    try {
      const [accRes, crsRes, instRes, notifRes] = await Promise.all([
        fetch("/api/client/account", { cache: "no-store" }),
        fetch("/api/courses", { cache: "no-store" }),
        fetch("/api/courses/instructor-portal", { cache: "no-store" }),
        fetch("/api/notifications", { cache: "no-store" }),
      ]);

      const accData = await accRes.json();
      const crsData = await crsRes.json();

      const resolvedClient = accData?.client || {
        fullName: "Customer",
        email: "",
        phone: "",
        photoUrl: "",
      };
      setClient(resolvedClient);

      setSettingsForm({
        fullName: resolvedClient.fullName || "",
        phone: resolvedClient.phone || "",
        city: resolvedClient.city || "",
        address: resolvedClient.address || "",
        photoUrl: resolvedClient.photoUrl || "",
        bankName: resolvedClient.bankName || "",
        accountName: resolvedClient.accountName || resolvedClient.fullName || "",
        accountNumber: resolvedClient.accountNumber || "",
      });

      setOrders(Array.isArray(accData?.orders) ? accData.orders : []);
      setDigitalOrders(
        Array.isArray(accData?.digitalOrders) ? accData.digitalOrders : []
      );

      const enrList = Array.isArray(accData?.enrollments)
        ? accData.enrollments
        : [];
      setEnrollments(enrList);
      if (enrList[0]?.enrollmentId && !selectedEnrollmentId) {
        setSelectedEnrollmentId(enrList[0].enrollmentId);
      }

      if (Array.isArray(crsData?.courses)) setCourses(crsData.courses);

      // ✅ የአሰልጣኝ ዳታ
      if (instRes.ok) {
        const instData = await instRes.json();
        if (instData?.ok && instData?.instructor) {
          setInstructorProfile(instData.instructor);
          setInstructorStudents(
            Array.isArray(instData.students) ? instData.students : []
          );
        }
      }

      // ✅ የማሳወቂያ ዳታ
      if (notifRes.ok) {
        const notifData = await notifRes.json();
        setNotifications(
          Array.isArray(notifData.notifications) ? notifData.notifications : []
        );
        setUnreadCount(Number(notifData.unreadCount || 0));
      }
    } catch {}
    setLoading(false);
  }

  useEffect(() => {
    loadAllDashboardData();
  }, []);

  async function handlePhotoUpload(file: File | undefined) {
    if (!file) return;
    setUploadingPhoto(true);
    setNotice("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "click-computer/profiles");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && (data.url || data.secure_url)) {
        const uploadedUrl = data.url || data.secure_url;
        setSettingsForm((prev) => ({ ...prev, photoUrl: uploadedUrl }));
        setNotice("✅ ፕሮፋይል ፎቶ በስኬት ተጭኗል! አሁን 'አስቀምጥ' ይጫኑ።");
      } else {
        setNotice(`❌ ${data.error || "ፎቶ መጫን አልተሳካም"}`);
      }
    } catch (err: any) {
      setNotice(`❌ ${err.message || "Upload error"}`);
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setNotice("");
    try {
      const res = await fetch("/api/client/account", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settingsForm),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setNotice("✅ የፕሮፋይል ፎቶ፣ አድራሻ እና የባንክ መረጃ በስኬት ተቀምጧል!");
        await loadAllDashboardData();
      } else {
        setNotice(`❌ ${data.error || "ማስቀመጥ አልተሳካም"}`);
      }
    } finally {
      setSavingSettings(false);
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
    setUnreadCount((c) => Math.max(0, c - 1));
  }

  const activeEnrollment =
    enrollments.find((e) => e.enrollmentId === selectedEnrollmentId) ||
    enrollments[0] ||
    null;
  const activeCourse = activeEnrollment
    ? courses.find((c) => c.id === activeEnrollment.courseId) || null
    : null;

  const instructorCourses = instructorProfile
    ? courses.filter((c) =>
        (instructorProfile.assignedCourseIds || []).includes(c.id)
      )
    : [];

  // ✅ የሚታዩ ታቦች (በሚና መሠረት)
  const visibleTabs: { key: Tab; label: string; badge?: number; icon: string }[] = [
    { key: "overview", label: "📊 አጠቃላይ እይታ", icon: "📊" },
    { key: "orders", label: `📦 የፊዚካል ኦርደር (${orders.length})`, icon: "📦" },
    { key: "digital", label: `⚡ ዲጂታል ግዥ (${digitalOrders.length})`, icon: "⚡" },
    { key: "training", label: `🎓 ስልጠና (${enrollments.length})`, icon: "🎓" },
    { key: "classroom", label: "🏫 የመማሪያ ክፍል", icon: "🏫" },
  ];

  if (isRegisteredInstructor) {
    visibleTabs.push({
      key: "instructor",
      label: "👨‍🏫 የአሰልጣኝ ክፍል",
      icon: "👨‍🏫",
    });
  }

  visibleTabs.push(
    {
      key: "messages",
      label: `✉️ መልዕክቶች${unreadCount > 0 ? ` (${unreadCount})` : ""}`,
      icon: "✉️",
      badge: unreadCount,
    },
    { key: "settings", label: "⚙️ ሴቲንግ & ባንክ", icon: "⚙️" }
  );

  return (
    <LanguageProvider>
      <div className="bg-slate-50 text-slate-900 min-h-screen">
        <PublicNav />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          {loading ? (
            <div className="bg-white rounded-2xl border border-sky-100 p-8 text-sm text-slate-500">
              ዳሽቦርድ በመጫን ላይ...
            </div>
          ) : (
            <>
              {/* Hero */}
              <div className="rounded-2xl bg-gradient-to-r from-blue-900 via-blue-800 to-sky-700 text-white p-5 sm:p-6 shadow-sm flex flex-wrap items-center justify-between gap-4 no-print">
                <div className="flex items-center gap-4">
                  {settingsForm.photoUrl ? (
                    <img
                      src={settingsForm.photoUrl}
                      alt={client?.fullName || "User"}
                      className="w-14 h-14 rounded-full object-cover border-2 border-sky-300"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-sky-500 text-white font-extrabold text-xl flex items-center justify-center border-2 border-sky-200">
                      {(client?.fullName || "C")[0]}
                    </div>
                  )}
                  <div>
                    <p className="text-[11px] font-bold text-sky-200 uppercase tracking-wider">
                      Click Computer Center · Dashboard
                    </p>
                    <h1 className="text-xl sm:text-2xl font-bold mt-0.5 flex items-center gap-2">
                      {client?.fullName || "ደንበኛ"}
                      {isRegisteredInstructor && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-500 text-white font-bold">
                          👨‍🏫 አሰልጣኝ
                        </span>
                      )}
                    </h1>
                    <p className="text-xs text-sky-100 mt-0.5">
                      {client?.email || ""}
                      {client?.phone ? ` · ${client.phone}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  <Link
                    href="/courses"
                    className="px-4 py-2.5 rounded-xl bg-white text-blue-900 hover:bg-sky-50 font-extrabold shadow-2xs"
                  >
                    🎓 በኮርስ ይመዝገቡ
                  </Link>
                  <Link
                    href="/store"
                    className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold"
                  >
                    🛍️ ዕቃ ይግዙ
                  </Link>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-2.5 rounded-xl bg-blue-950/60 hover:bg-blue-950 text-white font-bold border border-sky-300/30"
                  >
                    🖨️ ፕሪንት
                  </button>
                </div>
              </div>

              {notice && (
                <div className="p-3.5 rounded-xl bg-blue-950 text-white text-xs font-semibold border border-sky-400/40 no-print">
                  {notice}
                </div>
              )}

              {/* Tabs */}
              <div className="flex flex-wrap gap-2 border-b border-sky-100 pb-3 text-xs font-bold no-print">
                {visibleTabs.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTab(t.key)}
                    className={`px-3.5 py-2 rounded-xl relative ${
                      tab === t.key
                        ? "bg-blue-600 text-white"
                        : "bg-white text-slate-700 border border-slate-200"
                    }`}
                  >
                    {t.label}
                    {t.badge && t.badge > 0 ? (
                      <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white">
                        {t.badge > 9 ? "9+" : t.badge}
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>

              {/* Overview */}
              {tab === "overview" && (
                <div className="space-y-4">
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                    <div className="bg-white rounded-2xl border border-sky-100 p-4">
                      <p className="text-slate-500">የፊዚካል ኦርደር</p>
                      <p className="text-2xl font-extrabold text-blue-900 mt-1">
                        {orders.length}
                      </p>
                    </div>
                    <div className="bg-white rounded-2xl border border-sky-100 p-4">
                      <p className="text-slate-500">የዲጂታል ግዥ</p>
                      <p className="text-2xl font-extrabold text-sky-700 mt-1">
                        {digitalOrders.length}
                      </p>
                    </div>
                    <div className="bg-white rounded-2xl border border-sky-100 p-4">
                      <p className="text-slate-500">የስልጠና ምዝገባ</p>
                      <p className="text-2xl font-extrabold text-blue-900 mt-1">
                        {enrollments.length}
                      </p>
                    </div>
                    <div className="bg-white rounded-2xl border border-sky-100 p-4">
                      <p className="text-slate-500">አዲስ መልዕክት</p>
                      <p className="text-2xl font-extrabold text-rose-600 mt-1">
                        {unreadCount}
                      </p>
                    </div>
                  </div>

                  {isRegisteredInstructor && (
                    <div className="bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 rounded-2xl p-4">
                      <p className="font-bold text-orange-900 text-sm">
                        👨‍🏫 የአሰልጣኝ ሁኔታ
                      </p>
                      <p className="text-xs text-orange-800 mt-1">
                        {instructorStudents.length} ተማሪዎች ·{" "}
                        {(instructorProfile.assignedCourseIds || []).length} ኮርሶች
                      </p>
                      <button
                        type="button"
                        onClick={() => setTab("instructor")}
                        className="mt-2 px-3 py-1.5 rounded-lg bg-orange-500 text-white font-bold text-xs"
                      >
                        የአሰልጣኝ ክፍል ክፈት →
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Orders */}
              {tab === "orders" && (
                <div className="print-report bg-white rounded-2xl border border-sky-100 p-5 space-y-3 text-xs">
                  <h2 className="font-bold text-blue-950 text-base">
                    📦 የፊዚካል ዕቃ ኦርደር ሁኔታ
                  </h2>
                  {orders.length === 0 ? (
                    <p className="text-slate-500 py-4">ምንም የፊዚካል ኦርደር የለም።</p>
                  ) : (
                    <div className="space-y-2.5">
                      {orders.map((o: any, idx: number) => (
                        <div
                          key={o.id || o.orderId || idx}
                          className="p-4 rounded-xl border border-sky-100 bg-sky-50/30 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <p className="font-bold text-slate-900">
                              #{o.orderId || o.id} · {o.itemName || o.productName || "Order"}
                            </p>
                            <p className="text-slate-500">
                              {o.createdAt || ""} · ዋጋ:{" "}
                              {Number(o.total || o.amount || 0).toLocaleString()} ETB
                            </p>
                          </div>
                          <span className="px-3 py-1 rounded-full bg-sky-100 text-blue-900 font-bold">
                            {o.status || "processing"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Digital */}
              {tab === "digital" && (
                <div className="print-report bg-white rounded-2xl border border-sky-100 p-5 space-y-3 text-xs">
                  <h2 className="font-bold text-blue-950 text-base">
                    ⚡ የዲጂታል ግዥ ሁኔታ
                  </h2>
                  {digitalOrders.length === 0 ? (
                    <p className="text-slate-500 py-4">ምንም የዲጂታል ግዥ የለም።</p>
                  ) : (
                    <div className="space-y-2.5">
                      {digitalOrders.map((d: any, idx: number) => (
                        <div
                          key={d.id || d.orderId || idx}
                          className="p-4 rounded-xl border border-sky-100 bg-sky-50/30 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <p className="font-bold text-slate-900">
                              #{d.orderId || d.id} ·{" "}
                              {d.productTitle || d.title || "Digital Item"}
                            </p>
                            <p className="text-slate-500">
                              {Number(d.amount || d.price || 0).toLocaleString()} ETB
                            </p>
                          </div>
                          <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-900 font-bold">
                            {d.status || d.paymentStatus || "pending"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Training */}
              {tab === "training" && (
                <div className="print-report bg-white rounded-2xl border border-sky-100 p-5 space-y-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-bold text-blue-950 text-base">
                      🎓 የስልጠና ምዝገባ፣ ክፍያ እና ሰርትፊኬት
                    </h2>
                    <Link
                      href="/courses"
                      className="px-3.5 py-2 rounded-xl bg-blue-600 text-white font-bold no-print"
                    >
                      ➕ በስልጠና ይመዝገቡ
                    </Link>
                  </div>

                  {enrollments.length === 0 ? (
                    <p className="text-slate-500 py-4">ገና በስልጠና አልተመዘገቡም።</p>
                  ) : (
                    <div className="grid md:grid-cols-2 gap-4">
                      {enrollments.map((enr) => {
                        const isApproved = [
                          "enrolled",
                          "active",
                          "approved",
                          "completed",
                        ].includes(
                          String(enr.enrollmentStatus || "").toLowerCase()
                        );
                        return (
                          <div
                            key={enr.enrollmentId}
                            className="p-4 rounded-2xl border border-sky-100 bg-sky-50/40 space-y-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-bold text-slate-900 text-sm">
                                  {enr.courseTitle}
                                </p>
                                <p className="text-slate-500">{enr.enrollmentId}</p>
                              </div>
                              <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-900 font-bold">
                                {isApproved ? "✅ Approved" : enr.enrollmentStatus || "pending"}
                              </span>
                            </div>
                            <p>
                              <strong>ክፍያ:</strong>{" "}
                              {Number(enr.paidAmount || 0).toLocaleString()} /{" "}
                              {Number(enr.totalFee || 0).toLocaleString()} ETB
                            </p>
                            {enr.startDate && (
                              <p className="text-blue-900 font-semibold">
                                📅 የሚጀምርበት ቀን: {enr.startDate}
                              </p>
                            )}
                            {enr.instructorRemark && (
                              <p className="text-slate-700 bg-white p-2.5 rounded-xl border border-sky-100">
                                💬 {enr.instructorRemark}
                              </p>
                            )}
                            <div className="flex flex-wrap gap-2 pt-1 no-print">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedEnrollmentId(enr.enrollmentId);
                                  setTab("classroom");
                                }}
                                className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-bold"
                              >
                                🏫 የመማሪያ ክፍል
                              </button>
                              {enr.certificateStatus === "issued" && (
                                <Link
                                  href={`/courses/certificate/${enr.enrollmentId}`}
                                  className="px-3 py-1.5 rounded-lg bg-sky-700 text-white font-bold"
                                >
                                  🏆 ሰርትፊኬት
                                </Link>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Classroom */}
              {tab === "classroom" && (
                <div className="space-y-4">
                  {activeEnrollment ? (
                    <StudentClassroomWorkspace
                      enrollment={activeEnrollment}
                      course={activeCourse}
                    />
                  ) : (
                    <div className="bg-white rounded-2xl border border-sky-100 p-6 text-center space-y-3 text-xs">
                      <p className="font-bold text-slate-800">
                        በመጀመሪያ በስልጠና ኮርስ ይመዝገቡ።
                      </p>
                      <Link
                        href="/courses"
                        className="inline-block px-4 py-2 rounded-xl bg-blue-600 text-white font-bold"
                      >
                        🎓 ወደ ኮርስ ምዝገባ ይሂዱ
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {/* Instructor */}
              {tab === "instructor" && isRegisteredInstructor && (
                <div className="space-y-6">
                  <InstructorTeachingWorkspace
                    instructorId={instructorProfile.instructorId}
                    instructorName={instructorProfile.fullName}
                    courses={
                      instructorCourses.length > 0 ? instructorCourses : courses
                    }
                    students={instructorStudents}
                  />
                </div>
              )}

              {/* Messages */}
              {tab === "messages" && (
                <div className="bg-white rounded-2xl border border-sky-100 p-5 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-blue-950 text-base">
                      ✉️ መልዕክቶች ({notifications.length})
                    </h2>
                    {unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold text-[11px]">
                        {unreadCount} አዲስ
                      </span>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-slate-500 py-4">አዲስ መልዕክት የለም።</p>
                  ) : (
                    <div className="space-y-2.5">
                      {notifications.map((m) => (
                        <div
                          key={m.id}
                          className={`p-4 rounded-xl border space-y-1 ${
                            !m.isRead
                              ? "bg-sky-50/60 border-sky-300"
                              : "bg-white border-slate-200"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-bold text-blue-950 flex items-center gap-2">
                              {!m.isRead && (
                                <span className="w-2 h-2 rounded-full bg-rose-500" />
                              )}
                              {m.title}
                            </p>
                            <span className="text-[11px] text-slate-500">
                              {m.createdAt?.slice(0, 16).replace("T", " ")}
                            </span>
                          </div>
                          <p className="text-slate-700">{m.message}</p>
                          <div className="flex gap-2 pt-1">
                            {!m.isRead && (
                              <button
                                type="button"
                                onClick={() => markNotifRead(m.id)}
                                className="text-[11px] font-bold text-sky-700 hover:underline"
                              >
                                ✓ አንብቤዋለሁ
                              </button>
                            )}
                            {m.link && (
                              <Link
                                href={m.link}
                                className="text-[11px] font-bold text-orange-600 hover:underline"
                              >
                                → ይመልከቱ
                              </Link>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Settings */}
              {tab === "settings" && (
                <form
                  onSubmit={handleSaveSettings}
                  className="bg-white rounded-2xl border border-sky-100 p-6 max-w-3xl space-y-5 text-xs"
                >
                  <h2 className="font-bold text-blue-950 text-base">
                    ⚙️ የአካውንት ሴቲንግ
                  </h2>

                  <div className="flex flex-wrap items-center gap-4 p-4 rounded-2xl bg-sky-50/60 border border-sky-100">
                    {settingsForm.photoUrl ? (
                      <img
                        src={settingsForm.photoUrl}
                        alt="Profile"
                        className="w-16 h-16 rounded-full object-cover border-2 border-blue-600"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-blue-600 text-white font-extrabold text-xl flex items-center justify-center">
                        {(settingsForm.fullName || "U")[0]}
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-900 block">
                        ፕሮፋይል ፎቶ Upload
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingPhoto}
                        onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                        className="block text-xs text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:font-bold file:bg-blue-600 file:text-white hover:file:bg-blue-700"
                      />
                      {uploadingPhoto && (
                        <p className="text-[11px] text-blue-700 font-semibold">
                          ፎቶ በመጫን ላይ...
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold block mb-1">ሙሉ ስም</label>
                      <input
                        value={settingsForm.fullName}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, fullName: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="font-semibold block mb-1">ስልክ</label>
                      <input
                        value={settingsForm.phone}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, phone: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="font-semibold block mb-1">ከተማ</label>
                      <input
                        value={settingsForm.city}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, city: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="font-semibold block mb-1">አድራሻ</label>
                      <input
                        value={settingsForm.address}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, address: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-sky-50/50 border border-sky-200 space-y-3">
                    <p className="font-bold text-blue-950">🏦 የባንክ መረጃ</p>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <div>
                        <label className="font-semibold block mb-1">ባንክ ስም</label>
                        <input
                          value={settingsForm.bankName}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, bankName: e.target.value })
                          }
                          className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                        />
                      </div>
                      <div>
                        <label className="font-semibold block mb-1">Account Name</label>
                        <input
                          value={settingsForm.accountName}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, accountName: e.target.value })
                          }
                          className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                        />
                      </div>
                      <div>
                        <label className="font-semibold block mb-1">Account Number</label>
                        <input
                          value={settingsForm.accountNumber}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, accountNumber: e.target.value })
                          }
                          className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingSettings || uploadingPhoto}
                    className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
                  >
                    {savingSettings ? "በማስቀመጥ ላይ..." : "💾 ለውጦችን አስቀምጥ"}
                  </button>
                </form>
              )}
            </>
          )}
        </div>

        <PublicFooter />
      </div>
    </LanguageProvider>
  );
}
