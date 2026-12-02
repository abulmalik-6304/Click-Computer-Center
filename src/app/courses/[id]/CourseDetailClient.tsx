// src/app/courses/[id]/CourseDetailClient.tsx
"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/public/LanguageProvider";
import { BUSINESS_INFO } from "@/lib/public-constants";
import { computeEndDateFromDuration } from "@/lib/training-engine";
import Link from "next/link";

const BANK_ACCOUNTS = [
  {
    id: "Telebirr",
    nameAm: "ቴሌብር (Telebirr)",
    nameEn: "Telebirr",
    account:
      (BUSINESS_INFO as any).telebirr ||
      (BUSINESS_INFO as any).phone ||
      "09XXXXXXXX",
    holder: "Click Computer Center",
  },
  {
    id: "CBE",
    nameAm: "የኢትዮጵያ ንግድ ባንክ (CBE)",
    nameEn: "Commercial Bank of Ethiopia (CBE)",
    account: (BUSINESS_INFO as any).cbeAccount || "1000XXXXXXXXX",
    holder: "Click Computer Center",
  },
  {
    id: "Dashen Bank",
    nameAm: "ዳሽን ባንክ (Dashen Bank)",
    nameEn: "Dashen Bank",
    account: (BUSINESS_INFO as any).dashenAccount || "5XXXXXXXXXXXX",
    holder: "Click Computer Center",
  },
];

export default function CourseDetailClient({
  course,
  allCourses,
}: {
  course: any;
  allCourses: any[];
}) {
  const { lang, t } = useLanguage();
  const similar = allCourses.filter((c) => c.id !== course.id).slice(0, 3);

  const todayStr = new Date().toISOString().slice(0, 10);
  const defaultEndDate = computeEndDateFromDuration(
    todayStr,
    `${course.duration?.en || ""} ${course.duration?.am || ""}`
  );

  const [customer, setCustomer] = useState<any>(null);
  const [enrollment, setEnrollment] = useState<any>(null);
  const [instructors, setInstructors] = useState<any[]>([]);
  const [loadingEnroll, setLoadingEnroll] = useState(false);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [enrollSuccess, setEnrollSuccess] = useState("");
  const [enrollError, setEnrollError] = useState("");

  const [form, setForm] = useState({
    fullName: "",
    fullNameAm: "",
    email: "",
    phone: "",
    photoUrl: "",
    gender: "Male",
    studyMode: "Online (YouTube)",
    startDate: todayStr,
    endDate: defaultEndDate,
    selectedInstructorId: "",
    paymentPlan: "Full Payment",
    paymentMethod: "Telebirr",
    paidSubmitted: Number(course.fee || 0),
    transactionRef: "",
    receiptUrl: "",
  });

  const lessons: any[] = Array.isArray(course.lessons) ? course.lessons : [];
  const [activeLessonIndex, setActiveLessonIndex] = useState(0);

  useEffect(() => {
    fetch("/api/client/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.authenticated && d?.customer) {
          setCustomer(d.customer);
          setForm((prev) => ({
            ...prev,
            fullName: d.customer.fullName || prev.fullName,
            email: d.customer.email || prev.email,
          }));
        }
      })
      .catch(() => {});

    fetch(`/api/courses/instructors?courseId=${encodeURIComponent(course.id)}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.instructors)) {
          setInstructors(d.instructors);
        }
      })
      .catch(() => {});
  }, [course.id]);

  useEffect(() => {
    const emailQuery = customer?.email || form.email;
    if (!emailQuery) return;
    fetch(
      `/api/courses/enroll?courseId=${encodeURIComponent(
        course.id
      )}&email=${encodeURIComponent(emailQuery)}`,
      { cache: "no-store" }
    )
      .then((r) => r.json())
      .then((d) => {
        if (d?.enrollment) {
          setEnrollment(d.enrollment);
        }
      })
      .catch(() => {});
  }, [customer, course.id]);

  async function handleFileUpload(
    e: React.ChangeEvent<HTMLInputElement>,
    field: "receiptUrl" | "photoUrl"
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (field === "receiptUrl") setUploadingReceipt(true);
    setEnrollError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (data?.url) {
        setForm((prev) => ({ ...prev, [field]: data.url }));
      } else {
        const reader = new FileReader();
        reader.onload = () => {
          setForm((prev) => ({
            ...prev,
            [field]: String(reader.result || ""),
          }));
        };
        reader.readAsDataURL(file);
      }
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        setForm((prev) => ({
          ...prev,
          [field]: String(reader.result || ""),
        }));
      };
      reader.readAsDataURL(file);
    } finally {
      if (field === "receiptUrl") setUploadingReceipt(false);
    }
  }

  async function handleEnrollSubmit(e: React.FormEvent) {
    e.preventDefault();
    setEnrollError("");
    setEnrollSuccess("");
    setLoadingEnroll(true);
    try {
      const res = await fetch("/api/courses/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: course.id,
          ...form,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setEnrollError(data.error || "ምዝገባ አልተሳካም።");
      } else {
        setEnrollment(data.enrollment);
        setEnrollOpen(false);
        setEnrollSuccess(
          lang === "am"
            ? "✅ የምዝገባ እና የክፍያ ደረሰኝዎ ተልኳል! አድሚኑ ደረሰኙን አረጋግጦ Approve ሲያደርግዎት የስልጠና ቪዲዮዎች ይከፈቱልዎታል።"
            : "✅ Your enrollment and receipt have been submitted! Lessons unlock once Admin approves your receipt."
        );
      }
    } catch (err: any) {
      setEnrollError(err.message || "Network error");
    } finally {
      setLoadingEnroll(false);
    }
  }

  const isCompletedOrExpired =
    enrollment &&
    (enrollment.enrollmentStatus === "completed" || enrollment.isExpired);

  const isApprovedStudent =
    enrollment &&
    !isCompletedOrExpired &&
    enrollment.enrollmentStatus === "approved";

  const activeLesson = lessons[activeLessonIndex];

  return (
    <main className="min-h-screen bg-slate-50">
      <section
        className={`bg-gradient-to-br ${course.gradient} text-white py-16`}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 mb-4">
            <Link
              href="/courses"
              className="text-xs opacity-80 hover:opacity-100 inline-block"
            >
              ← {t("common.viewAll")}
            </Link>
            <Link
              href="/courses/instructor"
              className="text-xs bg-white/15 hover:bg-white/25 px-3 py-1.5 rounded-full font-semibold"
            >
              👨‍🏫 {lang === "am" ? "አሰልጣኝ መግቢያ / ምዝገባ" : "Instructor Portal"}
            </Link>
          </div>
          <div className="flex flex-col sm:flex-row items-start gap-6">
            <div className="text-6xl sm:text-7xl">{course.icon}</div>
            <div className="flex-1">
              <h1 className="text-3xl sm:text-4xl font-bold">
                {course.title[lang]}
              </h1>
              <p className="text-lg opacity-90 mt-3">
                {course.description[lang]}
              </p>
              <div className="flex flex-wrap gap-3 mt-4 text-sm">
                <span className="px-3 py-1 bg-white/20 rounded-full">
                  ⏱ {course.duration[lang]}
                </span>
                <span className="px-3 py-1 bg-white/20 rounded-full">
                  📊 {course.level[lang]}
                </span>
                <span className="px-3 py-1 bg-white/20 rounded-full">
                  💰 {Number(course.fee || 0).toLocaleString()} ETB
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {enrollSuccess && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm font-medium">
            {enrollSuccess}
          </div>
        </div>
      )}

      {/* Enrolled Student Status & Certificate */}
      {enrollment && (
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div className="bg-white rounded-2xl border-2 border-emerald-400 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  {isCompletedOrExpired
                    ? lang === "am"
                      ? "🏁 ስልጠና ተጠናቋል (Completed / Expired)"
                      : "🏁 Course Completed"
                    : isApprovedStudent
                    ? lang === "am"
                      ? "✅ የተረጋገጠ ሰልጣኝ (Approved)"
                      : "✅ Verified Student"
                    : lang === "am"
                    ? "⏳ ደረሰኝዎ በአድሚን እየተረጋገጠ ነው"
                    : "⏳ Pending Receipt Approval"}
                </span>
                <h2 className="text-lg font-bold text-slate-900">
                  {enrollment.studentName} ({enrollment.enrollmentId})
                </h2>
                {(enrollment.startDate || enrollment.endDate) && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    📅 {lang === "am" ? "የሚጀምርበት ቀን" : "Start"}:{" "}
                    <strong>{enrollment.startDate || "—"}</strong> ·{" "}
                    {lang === "am" ? "የሚጨርስበት ቀን" : "End"}:{" "}
                    <strong>{enrollment.endDate || "—"}</strong>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2 text-xs font-semibold">
                <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800">
                  {lang === "am" ? "የተከፈለ" : "Paid"}:{" "}
                  {Number(enrollment.paidAmount || 0).toLocaleString()} /{" "}
                  {Number(enrollment.totalFee || 0).toLocaleString()} ETB
                </span>
                {Number(enrollment.remainingBalance) > 0 && (
                  <span className="px-3 py-1 rounded-full bg-rose-100 text-rose-800">
                    {lang === "am" ? "ቀሪ ክፍያ" : "Remaining"}:{" "}
                    {Number(enrollment.remainingBalance).toLocaleString()} ETB
                  </span>
                )}
              </div>
            </div>

            {enrollment.certificateStatus === "issued" && (
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-bold text-emerald-800">
                  🏆 {lang === "am" ? "ሰርትፊኬትዎ ወጥቷል" : "Certificate Issued"}:{" "}
                  {enrollment.certificateId}
                </p>
                <Link
                  href={`/courses/certificate/${enrollment.enrollmentId}`}
                  className="py-2 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-xs"
                >
                  🏆{" "}
                  {lang === "am"
                    ? "ሰርትፊኬት ይመልከቱ / ያትሙ"
                    : "View / Print Certificate"}
                </Link>
              </div>
            )}
          </div>
        </section>
      )}

      {/* YouTube Classroom (Active when approved & not expired) */}
      {(lessons.length > 0 || course.youtubePlaylistId) &&
        !isCompletedOrExpired && (
          <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="font-bold text-slate-900 text-lg">
                  🎥{" "}
                  {lang === "am"
                    ? "የስልጠና ቪዲዮ ክፍል (YouTube Classroom)"
                    : "Course Video Classroom (YouTube)"}
                </h2>
                {!isApprovedStudent && lessons.length > 0 && (
                  <span className="text-xs bg-amber-100 text-amber-800 px-3 py-1 rounded-full font-medium">
                    {lang === "am"
                      ? "ደረሰኝ በአድሚን ሲጸድቅ ቪዲዮዎች ይከፈታሉ"
                      : "Unlocks after receipt approval"}
                  </span>
                )}
              </div>

              {lessons.length > 0 ? (
                <div className="grid lg:grid-cols-3 gap-5">
                  <div className="lg:col-span-2 space-y-2">
                    {activeLesson &&
                    (activeLesson.isFreePreview || isApprovedStudent) ? (
                      <>
                        <div className="aspect-video bg-slate-900 rounded-xl overflow-hidden">
                          <iframe
                            src={`https://www.youtube.com/embed/${activeLesson.videoId}?rel=0`}
                            title={
                              lang === "am"
                                ? activeLesson.titleAm
                                : activeLesson.titleEn
                            }
                            className="w-full h-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                        <p className="font-bold text-slate-900 text-sm pt-1">
                          {activeLessonIndex + 1}.{" "}
                          {lang === "am"
                            ? activeLesson.titleAm
                            : activeLesson.titleEn}
                        </p>
                      </>
                    ) : (
                      <div className="aspect-video bg-slate-900 text-white rounded-xl flex flex-col items-center justify-center p-6 text-center space-y-3">
                        <span className="text-4xl">🔒</span>
                        <p className="font-bold text-base">
                          {lang === "am"
                            ? "ይህ ትምህርት ለተረጋገጡ ሰልጣኞች ብቻ የተከፈተ ነው"
                            : "Locked until your receipt is approved"}
                        </p>
                        <button
                          type="button"
                          onClick={() => setEnrollOpen(true)}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 rounded-xl text-xs font-bold"
                        >
                          📝 {t("courses.enroll")}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                    {lessons.map((lesson, idx) => {
                      const unlocked =
                        lesson.isFreePreview || Boolean(isApprovedStudent);
                      const isSelected = idx === activeLessonIndex;
                      return (
                        <button
                          key={lesson.id || idx}
                          type="button"
                          onClick={() => setActiveLessonIndex(idx)}
                          className={`w-full text-left p-3 rounded-xl border transition flex items-start justify-between gap-2 ${
                            isSelected
                              ? "border-emerald-500 bg-emerald-50"
                              : "border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {idx + 1}.{" "}
                              {lang === "am" ? lesson.titleAm : lesson.titleEn}
                            </p>
                            {lesson.duration && (
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                ⏱ {lesson.duration}
                              </p>
                            )}
                          </div>
                          <span className="text-xs shrink-0">
                            {unlocked ? "▶️" : "🔒"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="aspect-video bg-slate-900 rounded-xl overflow-hidden">
                  <iframe
                    src={`https://www.youtube.com/embed/videoseries?list=${course.youtubePlaylistId}`}
                    title={course.title[lang]}
                    className="w-full h-full"
                    allowFullScreen
                  />
                </div>
              )}
            </div>
          </section>
        )}

      {/* Highlights + Enrollment Form */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <h2 className="font-bold text-slate-900 mb-3">
                📋 {lang === "am" ? "ምን ይማራሉ?" : "What You'll Learn"}
              </h2>
              <ul className="space-y-2">
                {course.highlights.map((h: any, i: number) => (
                  <li
                    key={i}
                    className="flex items-center gap-2 text-sm text-slate-700"
                  >
                    <span className="text-emerald-500 font-bold">✓</span>
                    {h[lang]}
                  </li>
                ))}
              </ul>
            </div>

            {enrollOpen && (
              <form
                onSubmit={handleEnrollSubmit}
                className="bg-white rounded-2xl border-2 border-emerald-400 p-6 space-y-4 shadow-md"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900">
                    📝{" "}
                    {lang === "am"
                      ? `በ "${course.title.am}" ይመዝገቡ`
                      : `Enroll in "${course.title.en}"`}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEnrollOpen(false)}
                    className="text-sm text-slate-500 hover:text-slate-800"
                  >
                    ✕
                  </button>
                </div>

                {enrollError && (
                  <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-xs font-medium">
                    {enrollError}
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      {lang === "am"
                        ? "ሙሉ ስም (በእንግሊዝኛ - ለሰርትፊኬት) *"
                        : "Full Name (English - Certificate) *"}
                    </label>
                    <input
                      type="text"
                      required
                      value={form.fullName}
                      onChange={(e) =>
                        setForm({ ...form, fullName: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      {lang === "am" ? "ሙሉ ስም (በአማርኛ)" : "Full Name (Amharic)"}
                    </label>
                    <input
                      type="text"
                      value={form.fullNameAm}
                      onChange={(e) =>
                        setForm({ ...form, fullNameAm: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      {lang === "am" ? "ስልክ ቁጥር *" : "Phone Number *"}
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="09..."
                      value={form.phone}
                      onChange={(e) =>
                        setForm({ ...form, phone: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      {lang === "am" ? "ኢሜይል *" : "Email *"}
                    </label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) =>
                        setForm({ ...form, email: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      {lang === "am"
                        ? "የፕሮፋይል ፎቶ (ለሰርትፊኬት)"
                        : "Profile Photo (For Certificate)"}
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, "photoUrl")}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      {lang === "am"
                        ? "አሰልጣኝ ይምረጡ (Optional)"
                        : "Select Instructor (Optional)"}
                    </label>
                    <select
                      value={form.selectedInstructorId}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          selectedInstructorId: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    >
                      <option value="">
                        {lang === "am"
                          ? "-- ማዕከሉ ይመድብልኝ --"
                          : "-- Center Assigned --"}
                      </option>
                      {instructors.map((inst) => (
                        <option
                          key={inst.instructorId}
                          value={inst.instructorId}
                        >
                          {inst.fullName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      {lang === "am" ? "የሚጀምርበት ቀን" : "Start Date"}
                    </label>
                    <input
                      type="date"
                      value={form.startDate}
                      onChange={(e) => {
                        const sDate = e.target.value;
                        setForm({
                          ...form,
                          startDate: sDate,
                          endDate: computeEndDateFromDuration(
                            sDate,
                            `${course.duration?.en || ""} ${
                              course.duration?.am || ""
                            }`
                          ),
                        });
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      {lang === "am" ? "የሚጨርስበት ቀን" : "End Date"}
                    </label>
                    <input
                      type="date"
                      value={form.endDate}
                      onChange={(e) =>
                        setForm({ ...form, endDate: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </div>
                </div>

                {/* Bank / Telebirr Payment & Receipt */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
                  <p className="font-bold text-slate-900">
                    💳{" "}
                    {lang === "am"
                      ? "ክፍያ ፈጽመው ደረሰኝ ያያይዙ (Telebirr / ንግድ ባንክ / ዳሽን ባንክ)"
                      : "Pay via Telebirr, CBE, or Dashen Bank & Attach Receipt"}
                  </p>

                  <div className="grid sm:grid-cols-3 gap-2">
                    {BANK_ACCOUNTS.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() =>
                          setForm({ ...form, paymentMethod: b.id })
                        }
                        className={`p-2.5 rounded-xl border text-left transition ${
                          form.paymentMethod === b.id
                            ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-500"
                            : "border-slate-200 bg-white"
                        }`}
                      >
                        <p className="font-bold text-slate-900">
                          {lang === "am" ? b.nameAm : b.nameEn}
                        </p>
                        <p className="text-emerald-700 font-mono font-bold mt-0.5">
                          {b.account}
                        </p>
                        <p className="text-[11px] text-slate-500">{b.holder}</p>
                      </button>
                    ))}
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">
                        {lang === "am"
                          ? "የከፈሉት ብር መጠን (ETB) *"
                          : "Amount Paid (ETB) *"}
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={form.paidSubmitted}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            paidSubmitted: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">
                        {lang === "am"
                          ? "የግብይት መለያ ቁጥር (Transaction Ref) *"
                          : "Transaction Reference / ID *"}
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. FT26123... / BGH8..."
                        value={form.transactionRef}
                        onChange={(e) =>
                          setForm({ ...form, transactionRef: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-600 mb-1">
                        {lang === "am"
                          ? "የደረሰኝ ፎቶ ይጫኑ (Receipt Image) *"
                          : "Upload Payment Receipt *"}
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileUpload(e, "receiptUrl")}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5"
                      />
                      {uploadingReceipt && (
                        <p className="text-emerald-700 mt-1">
                          ⏳ ደረሰኝ በመጫን ላይ...
                        </p>
                      )}
                      {form.receiptUrl && !uploadingReceipt && (
                        <p className="text-emerald-700 font-semibold mt-1">
                          ✅ ደረሰኝ ተያይዟል!
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loadingEnroll || uploadingReceipt}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold rounded-xl transition"
                >
                  {loadingEnroll
                    ? lang === "am"
                      ? "በመላክ ላይ..."
                      : "Submitting..."
                    : lang === "am"
                    ? "✅ ምዝገባና ደረሰኝ ላክ"
                    : "✅ Submit Enrollment & Receipt"}
                </button>
              </form>
            )}
          </div>

          {/* Right — Enroll box */}
          <div className="bg-white rounded-2xl border-2 border-emerald-300 p-5 h-fit lg:sticky lg:top-20">
            <p className="text-xs text-slate-500 uppercase">
              {t("courses.fee")}
            </p>
            <p className="text-3xl font-bold text-emerald-600 mt-1">
              {Number(course.fee || 0).toLocaleString()}
              <span className="text-sm text-slate-400 ml-1">ETB</span>
            </p>
            <p className="text-xs text-slate-500 mt-1">
              📅 {lang === "am" ? "የሚጀምርበት" : "Starts"}: {todayStr} →{" "}
              {defaultEndDate || "—"}
            </p>

            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => setEnrollOpen(true)}
                className="block w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-center transition"
              >
                📝 {t("courses.enroll")}
              </button>
              <a
                href={`${BUSINESS_INFO.whatsappUrl}?text=${encodeURIComponent(
                  `Hi! I want to enroll in: ${course.title.en} (${course.fee} ETB)`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-center transition"
              >
                💬 WhatsApp Info
              </a>
            </div>

            <p className="text-xs text-slate-500 mt-3 text-center">
              📍 {BUSINESS_INFO.address}
              <br />
              🕐 {BUSINESS_INFO.workingHours}
            </p>
          </div>
        </div>
      </section>

      {similar.length > 0 && (
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-4">
            🎓 {lang === "am" ? "ሌሎች ኮርሶች" : "Other Courses"}
          </h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {similar.map((c) => (
              <Link
                key={c.id}
                href={`/courses/${c.id}`}
                className="bg-white rounded-2xl border border-slate-200 hover:shadow-lg transition p-5 block"
              >
                <div className="text-4xl mb-2">{c.icon}</div>
                <h3 className="font-bold text-slate-900">{c.title[lang]}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  {c.duration[lang]} · {Number(c.fee).toLocaleString()} ETB
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
