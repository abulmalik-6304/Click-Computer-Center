// src/app/client/dashboard/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LanguageProvider } from "@/components/public/LanguageProvider";
import PublicNav from "@/components/public/PublicNav";
import PublicFooter from "@/components/public/PublicFooter";
import StudentClassroomWorkspace from "@/components/courses/StudentClassroomWorkspace";
import InstructorTeachingWorkspace from "@/components/courses/InstructorTeachingWorkspace";

export default function ClientDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [client, setClient] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [digitalOrders, setDigitalOrders] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [instructorProfile, setInstructorProfile] = useState<any>(null);
  const [instructorStudents, setInstructorStudents] = useState<any[]>([]);

  const [tab, setTab] = useState<
    | "overview"
    | "orders"
    | "digital"
    | "training"
    | "classroom"
    | "instructor"
    | "messages"
    | "settings"
  >("overview");
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState<string>("");

  // Settings Form (Profile Photo Upload, Address, Bank Details)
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

  // Instructor Application Form
  const [applyForm, setApplyForm] = useState({
    fullName: "",
    phone: "",
    photoUrl: "",
    specialization: "",
    revenueShareMode: "independent_50_50" as "internal" | "independent_50_50",
    assignedCourseIds: [] as string[],
  });
  const [applyingInstructor, setApplyingInstructor] = useState(false);
  const [notice, setNotice] = useState("");

  async function loadAllDashboardData() {
    setLoading(true);
    try {
      const [accRes, crsRes, instRes] = await Promise.all([
        fetch("/api/client/account", { cache: "no-store" }),
        fetch("/api/courses", { cache: "no-store" }),
        fetch("/api/courses/instructor-portal", { cache: "no-store" }),
      ]);

      const accData = await accRes.json();
      const crsData = await crsRes.json();

      const resolvedClient = accData?.client || {
        fullName: accData?.user?.name || "Customer",
        email: accData?.user?.email || "",
        phone: accData?.user?.phone || "",
        photoUrl: accData?.user?.image || "",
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

      setApplyForm((prev) => ({
        ...prev,
        fullName: resolvedClient.fullName || prev.fullName,
        phone: resolvedClient.phone || prev.phone,
        photoUrl: resolvedClient.photoUrl || prev.photoUrl,
      }));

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

      const sysMsgs: Array<{
        id: string;
        title: string;
        body: string;
        date: string;
      }> = [];
      for (const e of enrList) {
        if (e.instructorRemark) {
          sysMsgs.push({
            id: `enr-${e.enrollmentId}`,
            title: `ስልጠና: ${e.courseTitle}`,
            body: e.instructorRemark,
            date: e.startDate || e.enrolledDate || "",
          });
        }
      }
      if (Array.isArray(accData?.announcements)) {
        for (const a of accData.announcements) {
          sysMsgs.push({
            id: a.id || String(Math.random()),
            title: a.title || "የሲስተም ማሳሰቢያ",
            body: a.message || a.body || "",
            date: a.createdAt || "",
          });
        }
      }
      setMessages(sysMsgs);

      if (Array.isArray(crsData?.courses)) {
        setCourses(crsData.courses);
      }

      if (instRes.ok) {
        const instData = await instRes.json();
        if (instData?.ok && instData?.instructor) {
          setInstructorProfile(instData.instructor);
          setInstructorStudents(
            Array.isArray(instData.students) ? instData.students : []
          );
          setSettingsForm((prev) => ({
            ...prev,
            bankName: instData.instructor.bankName || prev.bankName,
            accountName:
              instData.instructor.accountName ||
              instData.instructor.fullName ||
              prev.accountName,
            accountNumber:
              instData.instructor.accountNumber || prev.accountNumber,
            photoUrl: instData.instructor.photoUrl || prev.photoUrl,
          }));
        }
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
        setApplyForm((prev) => ({ ...prev, photoUrl: uploadedUrl }));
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

  async function handleApplyInstructor(e: React.FormEvent) {
    e.preventDefault();
    setApplyingInstructor(true);
    setNotice("");
    try {
      const res = await fetch("/api/courses/instructor-portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "apply",
          ...applyForm,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setNotice(
          "✅ የአሰልጣኝነት ማመልከቻዎ ተልኳል! በአድሚን ሲጸድቅ ሙሉ የአሰልጣኝ ዳሽቦርድ ይከፈታል።"
        );
        await loadAllDashboardData();
      } else {
        setNotice(`❌ ${data.error || "ማመልከት አልተሳካም"}`);
      }
    } finally {
      setApplyingInstructor(false);
    }
  }

  const activeEnrollment =
    enrollments.find((e) => e.enrollmentId === selectedEnrollmentId) ||
    enrollments[0] ||
    null;
  const activeCourse = activeEnrollment
    ? courses.find((c) => c.id === activeEnrollment.courseId) || null
    : null;

  const isApprovedInstructor =
    instructorProfile &&
    ["active", "approved"].includes(
      String(instructorProfile.status || "").toLowerCase()
    );

  const is5050Instructor =
    instructorProfile?.revenueShareMode === "independent_50_50";

  const earnedBalance = Number(instructorProfile?.balanceEarned || 0);
  const withdrawnBalance = Number(instructorProfile?.balanceWithdrawn || 0);
  const availableBalance = Math.max(0, earnedBalance - withdrawnBalance);

  const instructorCourses = instructorProfile
    ? courses.filter((c) =>
        (instructorProfile.assignedCourseIds || []).includes(c.id)
      )
    : [];

  return (
    <LanguageProvider>
      <div className="bg-slate-50 text-slate-900">
        {/* Main Website Top Menu */}
        <PublicNav />

        {/* Dashboard Section Below Top Menu Inside the Website */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          {loading ? (
            <div className="bg-white rounded-2xl border border-sky-100 p-8 text-sm text-slate-500">
              ዳሽቦርድ በመጫን ላይ...
            </div>
          ) : (
            <>
              {/* Blue Brand Header Inside Main Website */}
              <div className="rounded-2xl bg-gradient-to-r from-blue-900 via-blue-800 to-sky-700 text-white p-5 sm:p-6 shadow-sm flex flex-wrap items-center justify-between gap-4 no-print">
                <div className="flex items-center gap-4">
                  {settingsForm.photoUrl || client?.photoUrl ? (
                    <img
                      src={settingsForm.photoUrl || client.photoUrl}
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
                      Click Computer Center · Account Dashboard
                    </p>
                    <h1 className="text-xl sm:text-2xl font-bold mt-0.5">
                      {client?.fullName || "ደንበኛ"}
                    </h1>
                    <p className="text-xs text-sky-100 mt-0.5">
                      {client?.email || ""}
                      {client?.phone ? ` · ${client.phone}` : ""}
                      {settingsForm.city ? ` · ${settingsForm.city}` : ""}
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

              {/* Dashboard Navigation Tabs */}
              <div className="flex flex-wrap gap-2 border-b border-sky-100 pb-3 text-xs font-bold no-print">
                <button
                  type="button"
                  onClick={() => setTab("overview")}
                  className={`px-3.5 py-2 rounded-xl ${
                    tab === "overview"
                      ? "bg-blue-600 text-white"
                      : "bg-white text-slate-700 border border-slate-200"
                  }`}
                >
                  📊 አጠቃላይ እይታ
                </button>
                <button
                  type="button"
                  onClick={() => setTab("orders")}
                  className={`px-3.5 py-2 rounded-xl ${
                    tab === "orders"
                      ? "bg-blue-600 text-white"
                      : "bg-white text-slate-700 border border-slate-200"
                  }`}
                >
                  📦 የፊዚካል ኦርደር ({orders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab("digital")}
                  className={`px-3.5 py-2 rounded-xl ${
                    tab === "digital"
                      ? "bg-blue-600 text-white"
                      : "bg-white text-slate-700 border border-slate-200"
                  }`}
                >
                  ⚡ ዲጂታል ግዥ ({digitalOrders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab("training")}
                  className={`px-3.5 py-2 rounded-xl ${
                    tab === "training"
                      ? "bg-blue-600 text-white"
                      : "bg-white text-slate-700 border border-slate-200"
                  }`}
                >
                  🎓 ስልጠና &amp; ሰርትፊኬት ({enrollments.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab("classroom")}
                  className={`px-3.5 py-2 rounded-xl ${
                    tab === "classroom"
                      ? "bg-blue-600 text-white"
                      : "bg-white text-slate-700 border border-slate-200"
                  }`}
                >
                  🏫 የመማሪያ ክፍል
                </button>
                <button
                  type="button"
                  onClick={() => setTab("instructor")}
                  className={`px-3.5 py-2 rounded-xl ${
                    tab === "instructor"
                      ? "bg-blue-600 text-white"
                      : "bg-white text-slate-700 border border-slate-200"
                  }`}
                >
                  👨‍🏫{" "}
                  {isApprovedInstructor ? "የአሰልጣኝ ክፍል" : "ለአሰልጣኝነት አመልክት"}
                </button>
                <button
                  type="button"
                  onClick={() => setTab("messages")}
                  className={`px-3.5 py-2 rounded-xl ${
                    tab === "messages"
                      ? "bg-blue-600 text-white"
                      : "bg-white text-slate-700 border border-slate-200"
                  }`}
                >
                  ✉️ የአድሚን መልዕክቶች ({messages.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab("settings")}
                  className={`px-3.5 py-2 rounded-xl ${
                    tab === "settings"
                      ? "bg-blue-600 text-white"
                      : "bg-white text-slate-700 border border-slate-200"
                  }`}
                >
                  ⚙️ ሴቲንግ &amp; ባንክ
                </button>
              </div>

              {/* 1. OVERVIEW */}
              {tab === "overview" && (
                <div className="space-y-6">
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                    <div className="bg-white rounded-2xl border border-sky-100 p-4">
                      <p className="text-slate-500">የፊዚካል ዕቃ ኦርደር</p>
                      <p className="text-2xl font-extrabold text-blue-900 mt-1">
                        {orders.length}
                      </p>
                    </div>
                    <div className="bg-white rounded-2xl border border-sky-100 p-4">
                      <p className="text-slate-500">የዲጂታል ግዥዎች</p>
                      <p className="text-2xl font-extrabold text-sky-700 mt-1">
                        {digitalOrders.length}
                      </p>
                    </div>
                    <div className="bg-white rounded-2xl border border-sky-100 p-4">
                      <p className="text-slate-500">የተመዘገቡት ስልጠናዎች</p>
                      <p className="text-2xl font-extrabold text-blue-900 mt-1">
                        {enrollments.length}
                      </p>
                    </div>
                    <div className="bg-white rounded-2xl border border-sky-100 p-4">
                      <p className="text-slate-500">የአድሚን መልዕክቶች</p>
                      <p className="text-2xl font-extrabold text-sky-700 mt-1">
                        {messages.length}
                      </p>
                    </div>
                  </div>

                  {instructorProfile && (
                    <div className="bg-white rounded-2xl border border-sky-200 p-5 space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-bold text-blue-950 text-sm">
                          💰 የአሰልጣኝ ገቢ ዳሽቦርድ (
                          {is5050Instructor ? "50% የገቢ ድርሻ" : "Internal"} ·{" "}
                          {instructorProfile.status})
                        </h2>
                        <button
                          type="button"
                          onClick={() => setTab("settings")}
                          className="px-3 py-1.5 rounded-lg bg-sky-50 text-blue-800 border border-sky-200 font-bold"
                        >
                          🏦 የባንክ አካውንት አስተካክል
                        </button>
                      </div>
                      <div className="grid sm:grid-cols-3 gap-3">
                        <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-100">
                          <span className="text-slate-500 block">
                            የአሁኑ ቀሪ / የሚገባ ገቢ (50% Share)
                          </span>
                          <strong className="text-lg font-extrabold text-blue-900">
                            {availableBalance.toLocaleString()} Birr
                          </strong>
                          {availableBalance === 0 && (
                            <span className="block text-[11px] text-slate-500 mt-0.5">
                              0 Birr — ሰልጣኝ ሲመዘገብ እና ክፍያ ሲጸድቅ 50% ይታያል
                            </span>
                          )}
                        </div>
                        <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-100">
                          <span className="text-slate-500 block">
                            ጠቅላላ የተገኘ ድርሻ
                          </span>
                          <strong className="text-lg font-extrabold text-sky-800">
                            {earnedBalance.toLocaleString()} Birr
                          </strong>
                        </div>
                        <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-100">
                          <span className="text-slate-500 block">
                            የተከፈለ / የወጣ
                          </span>
                          <strong className="text-lg font-extrabold text-slate-800">
                            {withdrawnBalance.toLocaleString()} Birr
                          </strong>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 2. PHYSICAL ORDERS */}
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
                              #{o.orderId || o.id} ·{" "}
                              {o.itemName || o.productName || "Order"}
                            </p>
                            <p className="text-slate-500">
                              {o.createdAt || ""} · ዋጋ:{" "}
                              {Number(o.total || o.amount || 0).toLocaleString()}{" "}
                              ETB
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

              {/* 3. DIGITAL ORDERS */}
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
                              {Number(
                                d.amount || d.price || 0
                              ).toLocaleString()}{" "}
                              ETB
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

              {/* 4. TRAINING PAYMENTS & CERTIFICATES */}
              {tab === "training" && (
                <div className="print-report bg-white rounded-2xl border border-sky-100 p-5 space-y-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-bold text-blue-950 text-base">
                      🎓 የስልጠና ክፍያ እና ሰርትፊኬት ፋይሎች
                    </h2>
                    <Link
                      href="/courses"
                      className="px-3.5 py-2 rounded-xl bg-blue-600 text-white font-bold no-print"
                    >
                      ➕ አዲስ ኮርስ ይመዝገቡ
                    </Link>
                  </div>

                  {enrollments.length === 0 ? (
                    <p className="text-slate-500 py-4">ገና በስልጠና አልተመዘገቡም።</p>
                  ) : (
                    <div className="grid md:grid-cols-2 gap-4">
                      {enrollments.map((enr) => (
                        <div
                          key={enr.enrollmentId}
                          className="p-4 rounded-2xl border border-sky-100 bg-sky-50/40 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-bold text-slate-900 text-sm">
                                {enr.courseTitle}
                              </p>
                              <p className="text-slate-500">
                                {enr.enrollmentId}
                                {enr.batchId ? ` · ባች: ${enr.batchId}` : ""}
                              </p>
                            </div>
                            <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-900 font-bold">
                              {enr.enrollmentStatus || "pending"}
                            </span>
                          </div>

                          <p>
                            <strong>የስልጠና ክፍያ:</strong>{" "}
                            {Number(enr.paidAmount || 0).toLocaleString()} /{" "}
                            {Number(enr.totalFee || 0).toLocaleString()} ETB
                            (ቀሪ:{" "}
                            {Number(enr.remainingBalance || 0).toLocaleString()}{" "}
                            ETB)
                          </p>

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
                                🏆 ሰርትፊኬት ፋይል / ፕሪንት
                              </Link>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 5. CLASSROOM */}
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

              {/* 6. INSTRUCTOR APPLICATION & WORKSPACE */}
              {tab === "instructor" && (
                <div className="space-y-6">
                  {isApprovedInstructor ? (
                    <InstructorTeachingWorkspace
                      instructorId={instructorProfile.instructorId}
                      instructorName={instructorProfile.fullName}
                      courses={
                        instructorCourses.length > 0
                          ? instructorCourses
                          : courses
                      }
                      students={instructorStudents}
                    />
                  ) : (
                    <form
                      onSubmit={handleApplyInstructor}
                      className="bg-white rounded-2xl border border-sky-100 p-6 max-w-2xl space-y-4 text-xs"
                    >
                      <div>
                        <h2 className="font-bold text-blue-950 text-base">
                          👨‍🏫 ለአሰልጣኝነት ማመልከቻ
                        </h2>
                        <p className="text-slate-500 mt-0.5">
                          አሰልጣኝ ለመሆን ያመልክቱ፤ የ50% የገቢ ድርሻ ወይም የተቋም
                          አሰልጣኝ መምረጥ ይችላሉ።
                        </p>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                          <label className="font-semibold block mb-1">
                            ሙሉ ስም *
                          </label>
                          <input
                            required
                            value={applyForm.fullName}
                            onChange={(e) =>
                              setApplyForm({
                                ...applyForm,
                                fullName: e.target.value,
                              })
                            }
                            className="w-full border border-slate-300 rounded-xl px-3 py-2"
                          />
                        </div>
                        <div>
                          <label className="font-semibold block mb-1">
                            ስልክ ቁጥር *
                          </label>
                          <input
                            required
                            value={applyForm.phone}
                            onChange={(e) =>
                              setApplyForm({
                                ...applyForm,
                                phone: e.target.value,
                              })
                            }
                            className="w-full border border-slate-300 rounded-xl px-3 py-2"
                          />
                        </div>
                        <div>
                          <label className="font-semibold block mb-1">
                            ስፔሻላይዜሽን / ሙያ *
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
                            className="w-full border border-slate-300 rounded-xl px-3 py-2"
                          />
                        </div>
                        <div>
                          <label className="font-semibold block mb-1">
                            የገቢ ድርሻ ምርጫ
                          </label>
                          <select
                            value={applyForm.revenueShareMode}
                            onChange={(e) =>
                              setApplyForm({
                                ...applyForm,
                                revenueShareMode: e.target.value as any,
                              })
                            }
                            className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                          >
                            <option value="independent_50_50">
                              50% የገቢ ድርሻ (Independent 50/50)
                            </option>
                            <option value="internal">
                              የተቋም አሰልጣኝ (Internal)
                            </option>
                          </select>
                        </div>
                      </div>
                      <button
                        type="submit"
                        disabled={applyingInstructor}
                        className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
                      >
                        {applyingInstructor
                          ? "በመላክ ላይ..."
                          : "📨 የአሰልጣኝነት ማመልከቻ አስገባ"}
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* 7. MESSAGES FROM ADMIN / SYSTEM */}
              {tab === "messages" && (
                <div className="bg-white rounded-2xl border border-sky-100 p-5 space-y-3 text-xs">
                  <h2 className="font-bold text-blue-950 text-base">
                    ✉️ በአድሚኑ / በሲስተሙ የተላኩ መልዕክቶች
                  </h2>
                  {messages.length === 0 ? (
                    <p className="text-slate-500 py-4">አዲስ መልዕክት የለም።</p>
                  ) : (
                    <div className="space-y-2.5">
                      {messages.map((m) => (
                        <div
                          key={m.id}
                          className="p-4 rounded-xl border border-sky-100 bg-sky-50/40 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-bold text-blue-950">{m.title}</p>
                            <span className="text-[11px] text-slate-500">
                              {m.date}
                            </span>
                          </div>
                          <p className="text-slate-700">{m.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 8. SETTINGS: PROFILE PHOTO UPLOAD, ADDRESS, BANK ACCOUNT & 50% REVENUE */}
              {tab === "settings" && (
                <form
                  onSubmit={handleSaveSettings}
                  className="bg-white rounded-2xl border border-sky-100 p-6 max-w-3xl space-y-5 text-xs"
                >
                  <h2 className="font-bold text-blue-950 text-base">
                    ⚙️ የአካውንት ሴቲንግ — ፕሮፋይል ፎቶ Upload፣ አድራሻ እና የባንክ መረጃ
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
                        የፕሮፋይል ፎቶ Upload ያድርጉ (ከኮምፒውተር / ስልክ)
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
                      <label className="font-semibold block mb-1">
                        ሙሉ ስም
                      </label>
                      <input
                        value={settingsForm.fullName}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            fullName: e.target.value,
                          })
                        }
                        className="w-full border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="font-semibold block mb-1">
                        ስልክ ቁጥር
                      </label>
                      <input
                        value={settingsForm.phone}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            phone: e.target.value,
                          })
                        }
                        className="w-full border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="font-semibold block mb-1">
                        ከተማ / ክልል
                      </label>
                      <input
                        value={settingsForm.city}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            city: e.target.value,
                          })
                        }
                        className="w-full border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="font-semibold block mb-1">
                        ዝርዝር አድራሻ
                      </label>
                      <input
                        value={settingsForm.address}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            address: e.target.value,
                          })
                        }
                        className="w-full border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-sky-50/50 border border-sky-200 space-y-3">
                    <p className="font-bold text-blue-950">
                      🏦 የባንክ መረጃ (Account Name, Account Number &amp; Bank
                      Name)
                    </p>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <div>
                        <label className="font-semibold block mb-1">
                          የባንክ ስም
                        </label>
                        <input
                          placeholder="ለምሳሌ: CBE, Telebirr, Dashen"
                          value={settingsForm.bankName}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              bankName: e.target.value,
                            })
                          }
                          className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                        />
                      </div>
                      <div>
                        <label className="font-semibold block mb-1">
                          የአካውንት ስም (Account Name)
                        </label>
                        <input
                          placeholder="የባንክ ደብተር / አካውንት ስም"
                          value={settingsForm.accountName}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              accountName: e.target.value,
                            })
                          }
                          className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                        />
                      </div>
                      <div>
                        <label className="font-semibold block mb-1">
                          የአካውንት ቁጥር (Account Number)
                        </label>
                        <input
                          placeholder="1000..."
                          value={settingsForm.accountNumber}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              accountNumber: e.target.value,
                            })
                          }
                          className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  {instructorProfile && (
                    <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-blue-950">
                          💼 የአሰልጣኝ የገቢ ድርሻ ሁኔታ (
                          {is5050Instructor ? "50% Share" : "Internal"})
                        </p>
                        <p className="text-slate-600">
                          የአሁኑ ቀሪ ገቢ:{" "}
                          <strong>
                            {availableBalance.toLocaleString()} Birr
                          </strong>{" "}
                          (የተገኘ: {earnedBalance.toLocaleString()} Birr · የወጣ:{" "}
                          {withdrawnBalance.toLocaleString()} Birr)
                        </p>
                      </div>
                    </div>
                  )}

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

        {/* Main Website Footer */}
        <PublicFooter />
      </div>
    </LanguageProvider>
  );
}
```[cite: 1]

<ElicitationsGroup message="ቀጣይ ልንቀጥልባቸው የምንችላቸው ክፍሎች፦">
  <Elicitation label="የአሰልጣኝ ፖርታል API ሙሉ ኮድ" query="የአሰልጣኝነት ማመልከቻ፣ የጸደቁ አሰልጣኞች ዳሽቦርድ፣ የ50% የገቢ ድርሻ እና የተማሪዎች ሊስት የሚያመጣ የ src/app/api/courses/instructor-portal/route.ts ሙሉ ኮድ ስጠኝ።"/>
  <Elicitation label="የሰርትፊኬት ገጽ ሙሉ ኮድ" query="የተማሪውን ፕሮፋይል ፎቶ እና ውጤት አካቶ የሚታተም የ src/app/courses/certificate/[id]/page.tsx ሙሉ ኮድ ስጠኝ።"/>
</ElicitationsGroup>
