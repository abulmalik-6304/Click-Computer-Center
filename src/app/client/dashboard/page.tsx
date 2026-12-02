// src/app/client/dashboard/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import StudentClassroomWorkspace from "@/components/courses/StudentClassroomWorkspace";
import InstructorTeachingWorkspace from "@/components/courses/InstructorTeachingWorkspace";

export default function ClientDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [client, setClient] = useState<any>(null);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [instructorProfile, setInstructorProfile] = useState<any>(null);
  const [instructorStudents, setInstructorStudents] = useState<any[]>([]);

  const [activeTab, setActiveTab] = useState<
    "dashboard" | "classroom" | "instructor" | "details"
  >("dashboard");
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState<string>("");

  // Instructor Application Form
  const [applyForm, setApplyForm] = useState({
    fullName: "",
    phone: "",
    photoUrl: "",
    specialization: "",
    revenueShareMode: "independent_50_50" as "internal" | "independent_50_50",
    assignedCourseIds: [] as string[],
  });
  const [submittingApp, setSubmittingApp] = useState(false);
  const [notice, setNotice] = useState("");

  async function loadDashboardData() {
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
        fullName: accData?.user?.name || "Member",
        email: accData?.user?.email || "",
        phone: accData?.user?.phone || "",
        photoUrl: accData?.user?.image || "",
      };
      setClient(resolvedClient);

      setApplyForm((prev) => ({
        ...prev,
        fullName: resolvedClient.fullName || prev.fullName,
        phone: resolvedClient.phone || prev.phone,
        photoUrl: resolvedClient.photoUrl || prev.photoUrl,
      }));

      const enrList = Array.isArray(accData?.enrollments)
        ? accData.enrollments
        : [];
      setEnrollments(enrList);
      if (enrList[0]?.enrollmentId && !selectedEnrollmentId) {
        setSelectedEnrollmentId(enrList[0].enrollmentId);
      }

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
        }
      }
    } catch {}
    setLoading(false);
  }

  useEffect(() => {
    loadDashboardData();
  }, []);

  async function handleInstructorApply(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingApp(true);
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
          "✅ የአሰልጣኝነት ማመልከቻዎ ተልኳል! ሲጸድቅ ሙሉ የአሰልጣኝ ክፍል በዚሁ ዳሽቦርድ ይከፈታል።"
        );
        await loadDashboardData();
      } else {
        setNotice(`❌ ${data.error || "ማመልከት አልተሳካም"}`);
      }
    } finally {
      setSubmittingApp(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6 text-sm text-slate-500">
        ዳሽቦርድ በመጫን ላይ...
      </div>
    );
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

  const instructorCourses = instructorProfile
    ? courses.filter((c) =>
        (instructorProfile.assignedCourseIds || []).includes(c.id)
      )
    : [];

  const availableShare = instructorProfile
    ? Math.max(
        0,
        Number(instructorProfile.balanceEarned || 0) -
          Number(instructorProfile.balanceWithdrawn || 0)
      )
    : 0;

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Clean Modern Dashboard Header */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-orange-950 text-white p-5 sm:p-6 border border-orange-500/30 flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-4">
          {client?.photoUrl ? (
            <img
              src={client.photoUrl}
              alt={client.fullName || "User"}
              className="w-14 h-14 rounded-full object-cover border-2 border-orange-400"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-orange-500 text-white font-extrabold text-xl flex items-center justify-center">
              {(client?.fullName || "C")[0]}
            </div>
          )}
          <div>
            <p className="text-[11px] font-bold text-orange-300 uppercase tracking-wide">
              Click Computer Center · Dashboard
            </p>
            <h1 className="text-xl sm:text-2xl font-bold mt-0.5">
              እንኳን ደህና መጡ — {client?.fullName || "ደንበኛ"}
            </h1>
            <p className="text-xs text-slate-300 mt-0.5">
              {client?.email || ""}
              {client?.phone ? ` · ${client.phone}` : ""}
              {isApprovedInstructor ? " · ✅ አሰልጣኝ" : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href="/courses"
            className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold shadow-sm"
          >
            🎓 በኮርስ ይመዝገቡ
          </Link>
          <button
            type="button"
            onClick={() => setActiveTab("instructor")}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
          >
            {isApprovedInstructor
              ? "👨‍🏫 የአሰልጣኝ ክፍል"
              : "✍️ ለአሰልጣኝነት ያመልክቱ"}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold border border-white/15"
          >
            🖨️ ፕሪንት
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-slate-900 text-white text-xs font-semibold border border-orange-500/40 no-print">
          {notice}
        </div>
      )}

      {/* Dashboard Sections */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 text-xs font-bold no-print">
        <button
          type="button"
          onClick={() => setActiveTab("dashboard")}
          className={`px-4 py-2 rounded-xl ${
            activeTab === "dashboard"
              ? "bg-orange-500 text-white"
              : "bg-white text-slate-700 border border-slate-200"
          }`}
        >
          📊 የእኔ ስልጠናዎች ({enrollments.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("classroom")}
          className={`px-4 py-2 rounded-xl ${
            activeTab === "classroom"
              ? "bg-orange-500 text-white"
              : "bg-white text-slate-700 border border-slate-200"
          }`}
        >
          🏫 የመማሪያ ክፍል & ፈተና
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("instructor")}
          className={`px-4 py-2 rounded-xl ${
            activeTab === "instructor"
              ? "bg-orange-500 text-white"
              : "bg-white text-slate-700 border border-slate-200"
          }`}
        >
          👨‍🏫{" "}
          {isApprovedInstructor
            ? "የአሰልጣኝ ዳሽቦርድ"
            : "ለአሰልጣኝነት አመልክት"}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("details")}
          className={`px-4 py-2 rounded-xl ${
            activeTab === "details"
              ? "bg-orange-500 text-white"
              : "bg-white text-slate-700 border border-slate-200"
          }`}
        >
          🪪 ሙሉ ዲቴል መረጃ
        </button>
      </div>

      {/* 1. NORMAL CLIENT / STUDENT DASHBOARD */}
      {activeTab === "dashboard" && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-3 gap-4 text-xs">
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <p className="text-slate-500">የተመዘገቡት ኮርሶች</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">
                {enrollments.length}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <p className="text-slate-500">የአሰልጣኝ ሁኔታ</p>
              <p className="text-sm font-extrabold text-emerald-700 mt-2">
                {isApprovedInstructor
                  ? "✅ የጸደቀ አሰልጣኝ"
                  : instructorProfile
                  ? `⏳ ${instructorProfile.status || "pending_approval"}`
                  : "አላመለከቱም"}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-slate-500">አዲስ ስልጠና</p>
                <p className="text-xs font-bold text-slate-900 mt-1">
                  ኮርስ መርጠው ይመዝገቡ
                </p>
              </div>
              <Link
                href="/courses"
                className="px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold shrink-0"
              >
                🎓 ይመዝገቡ →
              </Link>
            </div>
          </div>

          {enrollments.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
              <p className="text-3xl">🎓</p>
              <h2 className="font-bold text-slate-900 text-base">
                ገና በስልጠና ኮርስ አልተመዘገቡም
              </h2>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                የሚፈልጉትን ኮርስ በመምረጥ ክፍያ ከፍለው መመዝገብ ወይም ከላይ ባለው
                &ldquo;ለአሰልጣኝነት ያመልክቱ&rdquo; ቁልፍ አሰልጣኝ ለመሆን ማመልከት
                ይችላሉ።
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-1">
                <Link
                  href="/courses"
                  className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold"
                >
                  🎓 ወደ ኮርስ ምዝገባ ይሂዱ
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveTab("instructor")}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
                >
                  👨‍🏫 ለአሰልጣኝነት ያመልክቱ
                </button>
              </div>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {enrollments.map((enr) => {
                const isBlocked = enr.enrollmentStatus === "blocked";
                const isCompleted =
                  enr.enrollmentStatus === "completed" ||
                  enr.certificateStatus === "issued";

                return (
                  <div
                    key={enr.enrollmentId}
                    className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {enr.enrollmentId}
                          {enr.batchId ? ` · ${enr.batchId}` : ""}
                        </span>
                        <h3 className="font-bold text-slate-900 text-base mt-1.5">
                          {enr.courseTitle}
                        </h3>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          isBlocked
                            ? "bg-rose-100 text-rose-800"
                            : isCompleted ||
                              enr.enrollmentStatus === "approved"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {enr.enrollmentStatus || "pending"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border">
                      <div>
                        <span className="text-slate-500 block">
                          የተመዘገቡበት ቀን
                        </span>
                        <strong className="text-slate-900">
                          {enr.enrolledDate ||
                            String(enr.enrolledAt || "").slice(0, 10) ||
                            "—"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block">
                          ስልጠና የሚጀምርበት ቀን
                        </span>
                        <strong className="text-emerald-700">
                          {enr.startDate || "በቅርቡ ይገለጻል"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block">
                          የተከፈለ / ቀሪ ክፍያ
                        </span>
                        <strong className="text-slate-900">
                          {Number(enr.paidAmount || 0).toLocaleString()} /{" "}
                          {Number(enr.totalFee || 0).toLocaleString()} ETB
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block">ውጤት (/100)</span>
                        <strong className="text-orange-600">
                          {enr.score
                            ? `${enr.score}/100 (${enr.grade || ""})`
                            : "—"}
                        </strong>
                      </div>
                    </div>

                    {enr.instructorRemark && (
                      <p className="text-xs bg-orange-50 border border-orange-200 text-orange-950 p-2.5 rounded-xl">
                        📢 <strong>ማሳሰቢያ:</strong> {enr.instructorRemark}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2 pt-1 text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedEnrollmentId(enr.enrollmentId);
                          setActiveTab("classroom");
                        }}
                        className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white"
                      >
                        🏫 የመማሪያ ክፍል
                      </button>

                      {enr.certificateStatus === "issued" && (
                        <Link
                          href={`/courses/certificate/${enr.enrollmentId}`}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white"
                        >
                          🏆 ሰርትፊኬት
                        </Link>
                      )}

                      {isCompleted && (
                        <Link
                          href="/courses"
                          className="px-3.5 py-2 rounded-xl bg-orange-500 text-white"
                        >
                          ➕ ለሌላ ኮርስ ይመዝገቡ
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

      {/* 2. CLASSROOM WORKSPACE */}
      {activeTab === "classroom" && (
        <div className="space-y-4">
          {enrollments.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-700">ኮርስ ይምረጡ:</span>
              {enrollments.map((enr) => (
                <button
                  key={enr.enrollmentId}
                  type="button"
                  onClick={() => setSelectedEnrollmentId(enr.enrollmentId)}
                  className={`px-3 py-1.5 rounded-xl font-bold ${
                    activeEnrollment?.enrollmentId === enr.enrollmentId
                      ? "bg-slate-900 text-white"
                      : "bg-white border text-slate-700"
                  }`}
                >
                  {enr.courseTitle}
                </button>
              ))}
            </div>
          )}

          {activeEnrollment ? (
            <StudentClassroomWorkspace
              enrollment={activeEnrollment}
              course={activeCourse}
            />
          ) : (
            <div className="bg-white rounded-2xl border p-6 text-center space-y-3 text-xs">
              <p className="font-bold text-slate-800">
                የመማሪያ ክፍል ለመጠቀም በቅድሚያ በኮርስ ይመዝገቡ።
              </p>
              <Link
                href="/courses"
                className="inline-block px-4 py-2 rounded-xl bg-orange-500 text-white font-bold"
              >
                🎓 ወደ ምዝገባ ገጽ ይሂዱ
              </Link>
            </div>
          )}
        </div>
      )}

      {/* 3. INSTRUCTOR APPLICATION OR FULL APPROVED INSTRUCTOR WORKSPACE */}
      {activeTab === "instructor" && (
        <div className="space-y-6">
          {isApprovedInstructor ? (
            <>
              <div className="grid sm:grid-cols-3 gap-4 text-xs">
                <div className="bg-white rounded-2xl border p-4">
                  <p className="text-slate-500">የአሰልጣኝ ሁኔታ</p>
                  <p className="text-base font-extrabold text-emerald-700 mt-1">
                    ✅ ጸድቋል ({instructorProfile.status})
                  </p>
                </div>
                <div className="bg-white rounded-2xl border p-4">
                  <p className="text-slate-500">የገቢ ድርሻ</p>
                  <p className="text-base font-extrabold text-slate-900 mt-1">
                    {instructorProfile.revenueShareMode === "independent_50_50"
                      ? "50% የገቢ ድርሻ (50/50)"
                      : "Internal Staff"}
                  </p>
                </div>
                <div className="bg-white rounded-2xl border p-4">
                  <p className="text-slate-500">ተገኝቶ ያልወጣ ድርሻ</p>
                  <p className="text-base font-extrabold text-orange-600 mt-1">
                    {availableShare.toLocaleString()} ETB
                  </p>
                </div>
              </div>

              <InstructorTeachingWorkspace
                instructorId={instructorProfile.instructorId}
                instructorName={instructorProfile.fullName}
                courses={
                  instructorCourses.length > 0 ? instructorCourses : courses
                }
                students={instructorStudents}
              />
            </>
          ) : (
            <form
              onSubmit={handleInstructorApply}
              className="bg-white rounded-2xl border border-slate-200 p-6 max-w-2xl space-y-4 text-xs"
            >
              <div>
                <h2 className="font-bold text-slate-900 text-base">
                  👨‍🏫 ለአሰልጣኝነት ማመልከቻ ቅጽ
                </h2>
                <p className="text-slate-500 mt-0.5">
                  አሰልጣኝ ለመሆን ያመልክቱ፤ በአድሚን ሲጸድቅ ሙሉ የአሰልጣኝ ዳሽቦርድ፣
                  የሰልጣኞች ሊስት፣ ትምህርት/ፈተና መለጠፍ እና 50% የገቢ ድርሻ ያገኛሉ።
                </p>
              </div>

              {instructorProfile && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 font-semibold">
                  ⏳ የአሁኑ የማመልከቻ ሁኔታ:{" "}
                  <strong>{instructorProfile.status || "pending_approval"}</strong>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1">ሙሉ ስም *</label>
                  <input
                    required
                    value={applyForm.fullName}
                    onChange={(e) =>
                      setApplyForm({ ...applyForm, fullName: e.target.value })
                    }
                    className="w-full border rounded-xl px-3 py-2"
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
                      setApplyForm({ ...applyForm, phone: e.target.value })
                    }
                    className="w-full border rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">
                    ስፔሻላይዜሽን / ሙያ *
                  </label>
                  <input
                    required
                    placeholder="ለምሳሌ: Web Dev, Graphic Design, Networking"
                    value={applyForm.specialization}
                    onChange={(e) =>
                      setApplyForm({
                        ...applyForm,
                        specialization: e.target.value,
                      })
                    }
                    className="w-full border rounded-xl px-3 py-2"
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
                    className="w-full border rounded-xl px-3 py-2 bg-white"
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

              <div>
                <label className="font-semibold block mb-1">
                  ፕሮፋይል ፎቶ URL (አማራጭ)
                </label>
                <input
                  value={applyForm.photoUrl}
                  onChange={(e) =>
                    setApplyForm({ ...applyForm, photoUrl: e.target.value })
                  }
                  placeholder="https://..."
                  className="w-full border rounded-xl px-3 py-2"
                />
              </div>

              <div className="space-y-1.5">
                <p className="font-semibold text-slate-800">
                  የሚያሰለጥኗቸውን ኮርሶች ይምረጡ፦
                </p>
                <div className="grid sm:grid-cols-2 gap-2">
                  {courses.map((c) => (
                    <label
                      key={c.id}
                      className="flex items-center gap-2 p-2 rounded-lg border bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={applyForm.assignedCourseIds.includes(c.id)}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...applyForm.assignedCourseIds, c.id]
                            : applyForm.assignedCourseIds.filter(
                                (id) => id !== c.id
                              );
                          setApplyForm({ ...applyForm, assignedCourseIds: next });
                        }}
                      />
                      <span className="truncate">
                        {c.title?.am || c.title?.en}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingApp}
                className="px-6 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold"
              >
                {submittingApp
                  ? "በመላክ ላይ..."
                  : "📨 የአሰልጣኝነት ማመልከቻ አስገባ"}
              </button>
            </form>
          )}
        </div>
      )}

      {/* 4. FULL DETAIL & PRINTABLE VIEW */}
      {activeTab === "details" && (
        <div className="print-report bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between border-b pb-3">
            <h2 className="font-bold text-slate-900 text-base">
              🪪 ሙሉ ዲቴል መረጃ — {client?.fullName || "ደንበኛ"}
            </h2>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold no-print"
            >
              🖨️ Print
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border">
            <p>
              <strong>ሙሉ ስም:</strong> {client?.fullName || "—"}
            </p>
            <p>
              <strong>ኢሜይል:</strong> {client?.email || "—"}
            </p>
            <p>
              <strong>ስልክ:</strong> {client?.phone || "—"}
            </p>
            <p>
              <strong>አድራሻ:</strong> {client?.city || client?.address || "—"}
            </p>
            <p>
              <strong>የተመዘገቡት ኮርሶች:</strong> {enrollments.length}
            </p>
            <p>
              <strong>የአሰልጣኝ ሁኔታ:</strong>{" "}
              {instructorProfile ? instructorProfile.status : "አላመለከቱም"}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
