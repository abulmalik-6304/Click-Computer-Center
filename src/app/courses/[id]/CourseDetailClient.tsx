// src/app/courses/[id]/CourseDetailClient.tsx
"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/public/LanguageProvider";
import { BUSINESS_INFO } from "@/lib/public-constants";
import Link from "next/link";

export default function CourseDetailClient({
  course,
  allCourses,
}: {
  course: any;
  allCourses: any[];
}) {
  const { lang, t } = useLanguage();
  const similar = allCourses
    .filter((c) => c.id !== course.id)
    .slice(0, 3);

  const [customer, setCustomer] = useState<any>(null);
  const [enrollment, setEnrollment] = useState<any>(null);
  const [loadingEnroll, setLoadingEnroll] = useState(false);
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [enrollSuccess, setEnrollSuccess] = useState("");
  const [enrollError, setEnrollError] = useState("");

  const [form, setForm] = useState({
    fullName: "",
    fullNameAm: "",
    email: "",
    phone: "",
    gender: "Male",
    studyMode: "Online (YouTube)",
    paymentPlan: "Full Payment",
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
  }, []);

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
        setEnrollError(data.error || "Enrollment failed");
      } else {
        setEnrollment(data.enrollment);
        setEnrollOpen(false);
        setEnrollSuccess(
          lang === "am"
            ? "✅ በተሳካ ሁኔታ ተመዝግበዋል! ከታች የትምህርት ቪዲዮዎችን እና የምዝገባ ሁኔታዎን መከታተል ይችላሉ።"
            : "✅ Enrolled successfully! You can access your lessons and track status below."
        );
      }
    } catch (err: any) {
      setEnrollError(err.message || "Network error");
    } finally {
      setLoadingEnroll(false);
    }
  }

  const isApprovedOrPaid =
    enrollment &&
    (enrollment.enrollmentStatus === "approved" ||
      enrollment.enrollmentStatus === "active" ||
      Number(enrollment.paidAmount || 0) > 0);

  const activeLesson = lessons[activeLessonIndex];

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Hero */}
      <section
        className={`bg-gradient-to-br ${course.gradient} text-white py-16`}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            href="/courses"
            className="text-xs opacity-80 hover:opacity-100 mb-4 inline-block"
          >
            ← {t("common.viewAll")}
          </Link>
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
                {lessons.length > 0 && (
                  <span className="px-3 py-1 bg-white/20 rounded-full">
                    🎥 {lessons.length}{" "}
                    {lang === "am" ? "ቪዲዮዎች" : "Video Lessons"}
                  </span>
                )}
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

      {/* Enrolled Student Dashboard Banner */}
      {enrollment && (
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div className="bg-white rounded-2xl border-2 border-emerald-400 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  {lang === "am"
                    ? "🎓 የእርስዎ የስልጠና ሁኔታ"
                    : "🎓 Your Enrollment Status"}
                </span>
                <h2 className="text-lg font-bold text-slate-900">
                  {enrollment.studentName} ({enrollment.enrollmentId})
                </h2>
              </div>
              <div className="flex flex-wrap gap-2 text-xs font-semibold">
                <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-800">
                  {lang === "am" ? "ሁኔታ" : "Status"}:{" "}
                  {enrollment.enrollmentStatus}
                </span>
                <span
                  className={`px-3 py-1 rounded-full ${
                    Number(enrollment.remainingBalance) <= 0
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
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

            {(enrollment.score || enrollment.certificateStatus === "issued") && (
              <div className="grid sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-sm">
                <div className="bg-slate-50 p-3 rounded-xl">
                  <p className="text-xs text-slate-500">
                    {lang === "am" ? "ውጤት (Score)" : "Score / Grade"}
                  </p>
                  <p className="font-bold text-slate-900">
                    {enrollment.score ? `${enrollment.score}/100` : "—"}{" "}
                    {enrollment.grade ? `(${enrollment.grade})` : ""}
                  </p>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl">
                  <p className="text-xs text-slate-500">
                    {lang === "am" ? "ሰርትፊኬት" : "Certificate"}
                  </p>
                  <p className="font-bold text-emerald-700">
                    {enrollment.certificateStatus === "issued"
                      ? `✅ ${enrollment.certificateId}`
                      : lang === "am"
                      ? "በሂደት ላይ"
                      : "Pending"}
                  </p>
                </div>
                {enrollment.certificateStatus === "issued" && (
                  <div className="flex items-center">
                    <Link
                      href={`/courses/certificate/${enrollment.enrollmentId}`}
                      className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-center text-xs"
                    >
                      🏆{" "}
                      {lang === "am"
                        ? "ሰርትፊኬት ይመልከቱ / ያትሙ"
                        : "View / Print Certificate"}
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* YouTube Classroom (Lessons + Playlist) */}
      {(lessons.length > 0 || course.youtubePlaylistId) && (
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="font-bold text-slate-900 text-lg">
                🎥{" "}
                {lang === "am"
                  ? "የስልጠና ቪዲዮ ክፍል (YouTube Classroom)"
                  : "Course Video Classroom (YouTube)"}
              </h2>
              {!isApprovedOrPaid && lessons.length > 0 && (
                <span className="text-xs bg-amber-100 text-amber-800 px-3 py-1 rounded-full font-medium">
                  {lang === "am"
                    ? "ሙሉ ቪዲዮዎችን ለመክፈት ይመዝገቡ"
                    : "Enroll & get approved to unlock all lessons"}
                </span>
              )}
            </div>

            {lessons.length > 0 ? (
              <div className="grid lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 space-y-2">
                  {activeLesson &&
                  (activeLesson.isFreePreview || isApprovedOrPaid) ? (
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
                          ? "ይህ ትምህርት ለተመዘገቡ ሰልጣኞች የተዘጋጀ ነው"
                          : "This lesson is locked for enrolled students"}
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
                      lesson.isFreePreview || Boolean(isApprovedOrPaid);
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

      {/* Highlights + Enroll */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left — Highlights */}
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

            {/* Inline Enrollment Form */}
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
                  <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-xs">
                    {enrollError}
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-3 text-sm">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {lang === "am"
                        ? "ሙሉ ስም (በእንግሊዝኛ - ለሰርትፊኬት) *"
                        : "Full Name (English - For Certificate) *"}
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
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {lang === "am"
                        ? "ሙሉ ስም (በአማርኛ)"
                        : "Full Name (Amharic)"}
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
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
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
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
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
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {lang === "am" ? "የመማሪያ ሁኔታ" : "Study Mode"}
                    </label>
                    <select
                      value={form.studyMode}
                      onChange={(e) =>
                        setForm({ ...form, studyMode: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    >
                      <option value="Online (YouTube)">
                        {lang === "am"
                          ? "በኦንላይን (YouTube)"
                          : "Online (YouTube)"}
                      </option>
                      <option value="In-Person (Center)">
                        {lang === "am"
                          ? "በአካል (በማዕከሉ)"
                          : "In-Person (At Center)"}
                      </option>
                      <option value="Hybrid">
                        {lang === "am"
                          ? "ሁለቱም (Hybrid)"
                          : "Hybrid (Online + In-Person)"}
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {lang === "am" ? "የክፍያ አማራጭ" : "Payment Option"}
                    </label>
                    <select
                      value={form.paymentPlan}
                      onChange={(e) =>
                        setForm({ ...form, paymentPlan: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    >
                      <option value="Full Payment">
                        {lang === "am"
                          ? `ሙሉ ክፍያ (${Number(course.fee).toLocaleString()} ETB)`
                          : `Full Payment (${Number(course.fee).toLocaleString()} ETB)`}
                      </option>
                      <option value="2 Installments">
                        {lang === "am"
                          ? "በሁለት ጊዜ ክፍያ (50% + 50%)"
                          : "2 Installments (50% + 50%)"}
                      </option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loadingEnroll}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold rounded-xl transition"
                >
                  {loadingEnroll
                    ? lang === "am"
                      ? "በመመዝገብ ላይ..."
                      : "Registering..."
                    : lang === "am"
                    ? "✅ ምዝገባውን አረጋግጥ"
                    : "✅ Confirm Enrollment"}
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
              {lang === "am"
                ? "💳 በሙሉ ወይም በሁለት ጊዜ መክፈል ይቻላል"
                : "💳 Pay in full or in 2 installments"}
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

      {/* Similar courses */}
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
