// src/app/admin/courses/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { calculateScoreOutOf100, type AssessmentItem } from "@/lib/training-engine";

export default function AdminCoursesPage() {
  const [tab, setTab] = useState<
    "courses" | "revenue" | "certificates" | "instructors" | "students"
  >("courses");

  const [courses, setCourses] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [instructors, setInstructors] = useState<any[]>([]);
  const [access, setAccess] = useState<{ isAdmin: boolean; instructor: any }>({
    isAdmin: true,
    instructor: null,
  });
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [certSearch, setCertSearch] = useState("");

  // Course Editor
  const [editingCourse, setEditingCourse] = useState<any>(null);
  const [courseForm, setCourseForm] = useState<any>({
    id: "",
    titleAm: "",
    titleEn: "",
    descriptionAm: "",
    descriptionEn: "",
    icon: "💻",
    durationAm: "6 ሳምንት",
    durationEn: "6 weeks",
    levelAm: "መጀመሪያ",
    levelEn: "Beginner",
    fee: 3500,
    youtubePlaylistId: "",
    gradient: "from-emerald-500 to-teal-600",
    highlightsAm: "",
    highlightsEn: "",
    lessons: [],
  });

  // Student Modal (2-Installment Payment, Dynamic Assessments out of 100, Photo & Certificate)
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [studentForm, setStudentForm] = useState<any>({});
  const [assessments, setAssessments] = useState<AssessmentItem[]>([]);
  const [newExam, setNewExam] = useState({
    title: "Quiz / Test",
    earned: 0,
    maxScore: 10,
  });

  // New Instructor Form
  const [instForm, setInstForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    photoUrl: "",
    specialization: "",
    revenueShareMode: "internal" as "internal" | "independent_50_50",
    assignedCourseIds: [] as string[],
  });

  async function loadAll() {
    setLoading(true);
    try {
      const enrRes = await fetch("/api/admin/enrollments", { cache: "no-store" });
      const enrData = await enrRes.json();
      if (enrData.enrollments) setEnrollments(enrData.enrollments);
      if (enrData.access) {
        setAccess(enrData.access);
        if (!enrData.access.isAdmin) {
          setTab("students");
        }
      }

      if (!enrData.access || enrData.access.isAdmin) {
        const [cRes, iRes] = await Promise.all([
          fetch("/api/admin/courses", { cache: "no-store" }),
          fetch("/api/admin/instructors", { cache: "no-store" }),
        ]);
        const cData = await cRes.json();
        const iData = await iRes.json();
        if (cData.courses) setCourses(cData.courses);
        if (iData.instructors) setInstructors(iData.instructors);
      }
    } catch {}
    setLoading(false);
  }

  useEffect(() => {
    loadAll();
  }, []);

  function startEditCourse(c?: any) {
    if (!c) {
      setEditingCourse("new");
      setCourseForm({
        id: "",
        titleAm: "",
        titleEn: "",
        descriptionAm: "",
        descriptionEn: "",
        icon: "📚",
        durationAm: "6 ሳምንት",
        durationEn: "6 weeks",
        levelAm: "መጀመሪያ",
        levelEn: "Beginner",
        fee: 4000,
        youtubePlaylistId: "",
        gradient: "from-emerald-500 to-teal-600",
        highlightsAm: "",
        highlightsEn: "",
        lessons: [],
      });
      return;
    }
    setEditingCourse(c.id);
    setCourseForm({
      id: c.id,
      titleAm: c.titleAm || "",
      titleEn: c.titleEn || "",
      descriptionAm: c.descriptionAm || "",
      descriptionEn: c.descriptionEn || "",
      icon: c.icon || "📚",
      durationAm: c.durationAm || "",
      durationEn: c.durationEn || "",
      levelAm: c.levelAm || "",
      levelEn: c.levelEn || "",
      fee: Number(c.fee || 0),
      youtubePlaylistId: c.youtubePlaylistId || "",
      gradient: c.gradient || "from-slate-500 to-slate-700",
      highlightsAm: (c.highlightsAm || []).join(", "),
      highlightsEn: (c.highlightsEn || []).join(", "),
      lessons: Array.isArray(c.lessons) ? c.lessons : [],
    });
  }

  async function saveCourse(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const payload = {
      ...courseForm,
      highlightsAm: String(courseForm.highlightsAm || "")
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean),
      highlightsEn: String(courseForm.highlightsEn || "")
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean),
    };
    const isNew = editingCourse === "new";
    const res = await fetch("/api/admin/courses", {
      method: isNew ? "POST" : "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.ok) {
      setMsg("✅ ኮርሱ በተሳካ ሁኔታ ተቀምጧል!");
      setEditingCourse(null);
      loadAll();
    } else {
      setMsg(`❌ ${data.error || "Error"}`);
    }
  }

  function openStudentModal(s: any) {
    setSelectedStudent(s);
    setStudentForm({ ...s });
    let parsed: AssessmentItem[] = [];
    try {
      const raw = JSON.parse(s.assessmentsJson || "[]");
      if (Array.isArray(raw)) parsed = raw;
    } catch {}
    if (parsed.length === 0 && s.score) {
      parsed = [
        {
          id: "initial-score",
          title: "Overall Score",
          earned: Number(s.score) || 0,
          maxScore: 100,
        },
      ];
    }
    setAssessments(parsed);
  }

  const computedScore = useMemo(
    () => calculateScoreOutOf100(assessments),
    [assessments]
  );

  function addAssessmentItem() {
    if (!newExam.title.trim() || Number(newExam.maxScore) <= 0) return;
    setAssessments((prev) => [
      ...prev,
      {
        id: `exam-${Date.now()}`,
        title: newExam.title.trim(),
        earned: Number(newExam.earned) || 0,
        maxScore: Number(newExam.maxScore) || 10,
      },
    ]);
    setNewExam({ title: "", earned: 0, maxScore: 10 });
  }

  async function saveStudentUpdate(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const payload = {
      ...studentForm,
      assessments,
      score:
        assessments.length > 0 ? String(computedScore.score) : studentForm.score,
      grade: assessments.length > 0 ? computedScore.grade : studentForm.grade,
    };
    const res = await fetch("/api/admin/enrollments", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.ok) {
      setMsg("✅ የተማሪው ፕሮፋይል፣ ክፍያ፣ ውጤት እና ሰርትፊኬት ተዘምኗል!");
      setSelectedStudent(null);
      loadAll();
    } else {
      setMsg(`❌ ${data.error || "Failed"}`);
    }
  }

  async function createInstructor(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/admin/instructors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(instForm),
    });
    const data = await res.json();
    if (data.ok) {
      setMsg("✅ አሰልጣኙ ተመዝግቧል!");
      setInstForm({
        fullName: "",
        email: "",
        phone: "",
        password: "",
        photoUrl: "",
        specialization: "",
        revenueShareMode: "internal",
        assignedCourseIds: [],
      });
      loadAll();
    } else {
      setMsg(`❌ ${data.error || "Error"}`);
    }
  }

  async function updateInstructor(instructorId: string, patch: any) {
    const res = await fetch("/api/admin/instructors", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ instructorId, ...patch }),
    });
    const data = await res.json();
    if (data.ok) {
      setMsg("✅ የአሰልጣኙ መረጃ/ሁኔታ ተዘምኗል!");
      loadAll();
    } else {
      setMsg(`❌ ${data.error || "Failed"}`);
    }
  }

  // Revenue by Course Type
  const revenueByCourse = useMemo(() => {
    const map = new Map<
      string,
      {
        courseId: string;
        courseTitle: string;
        studentsCount: number;
        totalFee: number;
        paidAmount: number;
        remainingBalance: number;
      }
    >();

    for (const e of enrollments) {
      const key = e.courseId || e.courseTitle;
      const cur = map.get(key) || {
        courseId: e.courseId,
        courseTitle: e.courseTitle,
        studentsCount: 0,
        totalFee: 0,
        paidAmount: 0,
        remainingBalance: 0,
      };
      cur.studentsCount += 1;
      cur.totalFee += Number(e.totalFee || 0);
      cur.paidAmount += Number(e.paidAmount || 0);
      cur.remainingBalance += Number(e.remainingBalance || 0);
      map.set(key, cur);
    }
    return Array.from(map.values());
  }, [enrollments]);

  // Certificate Eligible & Searched Students
  const certificateStudents = useMemo(() => {
    const q = certSearch.trim().toLowerCase();
    return enrollments.filter((s) => {
      const fullyPaid = Number(s.remainingBalance || 0) <= 0 && Number(s.paidAmount || 0) > 0;
      const completedOrIssued =
        s.enrollmentStatus === "completed" ||
        s.certificateStatus === "issued" ||
        fullyPaid;
      if (!completedOrIssued) return false;
      if (!q) return true;
      return (
        String(s.studentName || "").toLowerCase().includes(q) ||
        String(s.studentNameAm || "").toLowerCase().includes(q) ||
        String(s.phone || "").toLowerCase().includes(q) ||
        String(s.courseTitle || "").toLowerCase().includes(q) ||
        String(s.certificateId || "").toLowerCase().includes(q)
      );
    });
  }, [enrollments, certSearch]);

  // Active vs Expired students for instructor view
  const activeStudents = useMemo(() => {
    if (access.isAdmin) return enrollments;
    return enrollments.filter(
      (s) => s.enrollmentStatus !== "completed" && s.isExpired !== true
    );
  }, [enrollments, access.isAdmin]);

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            🎓{" "}
            {access.isAdmin
              ? "የስልጠና ኮርሶች፣ ገቢ፣ ሰርትፊኬት እና አሰልጣኞች ማዕከል"
              : `የአሰልጣኝ ዳሽቦርድ — ${access.instructor?.name || ""}`}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {access.isAdmin
              ? "ኮርሶችን፣ የ2 ጊዜ ክፍያዎችን፣ የገቢ ሪፖርትን፣ ሰርትፊኬቶችን እና የ50% የአሰልጣኝ ድርሻን ያስተዳድሩ"
              : "የተመደቡልዎትን ኮርሶች እና ተማሪዎች ውጤት ያስገቡ (ከ100 በራሱ ይሰላል)"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setTab("courses");
            startEditCourse();
          }}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl"
        >
          ➕ አዲስ ኮርስ ጨምር
        </button>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-slate-900 text-white text-xs font-medium">
          {msg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setTab("courses")}
          className={`px-4 py-2 rounded-xl text-xs font-bold ${
            tab === "courses"
              ? "bg-slate-900 text-white"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          📚 ኮርሶች & YouTube
        </button>
        <button
          type="button"
          onClick={() => setTab("students")}
          className={`px-4 py-2 rounded-xl text-xs font-bold ${
            tab === "students"
              ? "bg-slate-900 text-white"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          👨‍🎓 ተማሪዎች & ክፍያ ({activeStudents.length})
        </button>
        {access.isAdmin && (
          <>
            <button
              type="button"
              onClick={() => setTab("revenue")}
              className={`px-4 py-2 rounded-xl text-xs font-bold ${
                tab === "revenue"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              💰 የኮርስ ገቢ ሪፖርት
            </button>
            <button
              type="button"
              onClick={() => setTab("certificates")}
              className={`px-4 py-2 rounded-xl text-xs font-bold ${
                tab === "certificates"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              🏆 ሰርትፊኬት ዝግጅት ({certificateStudents.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("instructors")}
              className={`px-4 py-2 rounded-xl text-xs font-bold ${
                tab === "instructors"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              👨‍🏫 አሰልጣኞች & 50% ድርሻ ({instructors.length})
            </button>
          </>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">በመጫን ላይ...</p>
      ) : (
        <>
          {/* 1. COURSES & LESSONS */}
          {tab === "courses" && (
            <div className="space-y-6">
              {editingCourse && (
                <form
                  onSubmit={saveCourse}
                  className="bg-white rounded-2xl border-2 border-emerald-400 p-6 space-y-4 shadow-sm"
                >
                  <div className="flex justify-between items-center">
                    <h2 className="font-bold text-slate-900">
                      {editingCourse === "new"
                        ? "➕ አዲስ ኮርስ ጨምር"
                        : `✏️ ኮርስ ማስተካከያ (${courseForm.titleEn})`}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setEditingCourse(null)}
                      className="text-xs px-3 py-1 bg-slate-100 rounded-lg"
                    >
                      ዝጋ
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="font-semibold block mb-1">
                        ርዕስ (አማርኛ) *
                      </label>
                      <input
                        required
                        value={courseForm.titleAm}
                        onChange={(e) =>
                          setCourseForm({ ...courseForm, titleAm: e.target.value })
                        }
                        className="w-full border rounded-lg px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="font-semibold block mb-1">
                        Title (English) *
                      </label>
                      <input
                        required
                        value={courseForm.titleEn}
                        onChange={(e) =>
                          setCourseForm({ ...courseForm, titleEn: e.target.value })
                        }
                        className="w-full border rounded-lg px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="font-semibold block mb-1">
                        ዋጋ (Fee in ETB) *
                      </label>
                      <input
                        type="number"
                        required
                        value={courseForm.fee}
                        onChange={(e) =>
                          setCourseForm({
                            ...courseForm,
                            fee: Number(e.target.value),
                          })
                        }
                        className="w-full border rounded-lg px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="font-semibold block mb-1">
                        የቆይታ ጊዜ (አማርኛ)
                      </label>
                      <input
                        value={courseForm.durationAm}
                        onChange={(e) =>
                          setCourseForm({
                            ...courseForm,
                            durationAm: e.target.value,
                          })
                        }
                        className="w-full border rounded-lg px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="font-semibold block mb-1">
                        Duration (English)
                      </label>
                      <input
                        value={courseForm.durationEn}
                        onChange={(e) =>
                          setCourseForm({
                            ...courseForm,
                            durationEn: e.target.value,
                          })
                        }
                        className="w-full border rounded-lg px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="font-semibold block mb-1">Icon</label>
                      <input
                        value={courseForm.icon}
                        onChange={(e) =>
                          setCourseForm({ ...courseForm, icon: e.target.value })
                        }
                        className="w-full border rounded-lg px-3 py-2"
                      />
                    </div>
                  </div>

                  {/* YouTube Lessons */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-slate-800">
                        🎥 የዩቲዩብ ቪዲዮ ሊንኮች
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setCourseForm({
                            ...courseForm,
                            lessons: [
                              ...(courseForm.lessons || []),
                              {
                                id: `lesson-${Date.now()}`,
                                titleAm: "",
                                titleEn: "",
                                youtubeUrl: "",
                                duration: "",
                                isFreePreview: false,
                              },
                            ],
                          })
                        }
                        className="px-3 py-1 bg-slate-900 text-white text-xs rounded-lg"
                      >
                        + ቪዲዮ ጨምር
                      </button>
                    </div>
                    {(courseForm.lessons || []).map((lesson: any, idx: number) => (
                      <div
                        key={lesson.id || idx}
                        className="grid sm:grid-cols-11 gap-2 bg-white p-2.5 rounded-lg border text-xs items-center"
                      >
                        <input
                          placeholder="ርዕስ (አማ)"
                          value={lesson.titleAm}
                          onChange={(e) => {
                            const copy = [...courseForm.lessons];
                            copy[idx] = { ...lesson, titleAm: e.target.value };
                            setCourseForm({ ...courseForm, lessons: copy });
                          }}
                          className="sm:col-span-3 border rounded px-2 py-1.5"
                        />
                        <input
                          placeholder="Title (EN)"
                          value={lesson.titleEn}
                          onChange={(e) => {
                            const copy = [...courseForm.lessons];
                            copy[idx] = { ...lesson, titleEn: e.target.value };
                            setCourseForm({ ...courseForm, lessons: copy });
                          }}
                          className="sm:col-span-3 border rounded px-2 py-1.5"
                        />
                        <input
                          placeholder="YouTube URL"
                          value={lesson.youtubeUrl}
                          onChange={(e) => {
                            const copy = [...courseForm.lessons];
                            copy[idx] = {
                              ...lesson,
                              youtubeUrl: e.target.value,
                            };
                            setCourseForm({ ...courseForm, lessons: copy });
                          }}
                          className="sm:col-span-4 border rounded px-2 py-1.5"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const copy = courseForm.lessons.filter(
                              (_: any, i: number) => i !== idx
                            );
                            setCourseForm({ ...courseForm, lessons: copy });
                          }}
                          className="sm:col-span-1 text-rose-600 font-bold"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-emerald-600 text-white text-xs font-bold rounded-xl"
                  >
                    💾 ኮርሱን አስቀምጥ
                  </button>
                </form>
              )}

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {courses.map((c) => (
                  <div
                    key={c.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between space-y-3"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-3xl">{c.icon}</span>
                        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                          {Number(c.fee).toLocaleString()} ETB
                        </span>
                      </div>
                      <h3 className="font-bold text-slate-900 mt-2">
                        {c.titleAm} / {c.titleEn}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        ⏱ {c.durationAm} · 🎥 {(c.lessons || []).length} ቪዲዮዎች
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => startEditCourse(c)}
                      className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl"
                    >
                      ✏️ አስተካክል & YouTube ጨምር
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. STUDENTS, 2-INSTALLMENT PAYMENT, RECEIPT APPROVAL & DYNAMIC SCORES */}
          {tab === "students" && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b text-slate-600">
                  <tr>
                    <th className="p-3">ሰልጣኝ</th>
                    <th className="p-3">ኮርስ & ጊዜ</th>
                    <th className="p-3">1ኛ / 2ኛ ክፍያ</th>
                    <th className="p-3">ቀሪ ብር</th>
                    <th className="p-3">ደረሰኝ & ሁኔታ</th>
                    <th className="p-3">ውጤት (/100)</th>
                    <th className="p-3">እርምጃ</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {activeStudents.map((s) => (
                    <tr key={s.enrollmentId} className="hover:bg-slate-50">
                      <td className="p-3 flex items-center gap-2.5">
                        {s.photoUrl ? (
                          <img
                            src={s.photoUrl}
                            alt={s.studentName}
                            className="w-9 h-9 rounded-full object-cover border shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-700 shrink-0">
                            {(s.studentName || "S")[0]}
                          </div>
                        )}
                        <div>
                          <p className="font-bold text-slate-900">
                            {s.studentName}
                          </p>
                          <p className="text-slate-500">{s.phone}</p>
                        </div>
                      </td>
                      <td className="p-3">
                        <p className="font-semibold">{s.courseTitle}</p>
                        {(s.startDate || s.endDate) && (
                          <p className="text-[11px] text-slate-500">
                            📅 {s.startDate || "—"} → {s.endDate || "—"}
                          </p>
                        )}
                      </td>
                      <td className="p-3">
                        1ኛ: {Number(s.installment1 || 0).toLocaleString()}
                        <br />
                        2ኛ: {Number(s.installment2 || 0).toLocaleString()}
                      </td>
                      <td className="p-3 font-bold">
                        <span
                          className={
                            Number(s.remainingBalance) > 0
                              ? "text-rose-600"
                              : "text-emerald-600"
                          }
                        >
                          {Number(s.remainingBalance || 0).toLocaleString()} ETB
                        </span>
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold ${
                            s.enrollmentStatus === "approved" ||
                            s.enrollmentStatus === "completed"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {s.enrollmentStatus}
                        </span>
                        {s.paymentMethod && (
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {s.paymentMethod}
                          </p>
                        )}
                      </td>
                      <td className="p-3 font-bold text-slate-900">
                        {s.score ? `${s.score}/100 (${s.grade || ""})` : "—"}
                      </td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => openStudentModal(s)}
                          className="px-3 py-1.5 bg-slate-900 text-white rounded-lg font-semibold"
                        >
                          {access.isAdmin ? "✏️ አስተካክል" : "📝 ውጤት ሙላ"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 3. REVENUE REPORT BY COURSE TYPE */}
          {tab === "revenue" && access.isAdmin && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <h2 className="font-bold text-slate-900 text-base">
                💰 በኮርስ አይነት የተገኘ የስልጠና ገቢ ሪፖርት
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b text-slate-600">
                    <tr>
                      <th className="p-3">የኮርስ አይነት</th>
                      <th className="p-3">ሰልጣኞች</th>
                      <th className="p-3">ጠቅላላ ክፍያ (Expected)</th>
                      <th className="p-3">የተረጋገጠ ገቢ (Collected)</th>
                      <th className="p-3">ቀሪ ክፍያ (Balance)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {revenueByCourse.map((r) => (
                      <tr key={r.courseTitle}>
                        <td className="p-3 font-bold text-slate-900">
                          {r.courseTitle}
                        </td>
                        <td className="p-3">{r.studentsCount}</td>
                        <td className="p-3">
                          {r.totalFee.toLocaleString()} ETB
                        </td>
                        <td className="p-3 font-bold text-emerald-700">
                          {r.paidAmount.toLocaleString()} ETB
                        </td>
                        <td className="p-3 font-bold text-rose-600">
                          {r.remainingBalance.toLocaleString()} ETB
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. CERTIFICATE CENTER WITH SEARCH & PRINTABLE PHOTO */}
          {tab === "certificates" && access.isAdmin && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-bold text-slate-900 text-base">
                  🏆 ሰርትፊኬት ዝግጅት እና መላኪያ
                </h2>
                <input
                  type="search"
                  placeholder="🔍 በሰልጣኝ ስም፣ በስልክ ወይም በኮርስ ፈልግ..."
                  value={certSearch}
                  onChange={(e) => setCertSearch(e.target.value)}
                  className="border border-slate-300 rounded-xl px-3.5 py-2 text-xs w-full sm:w-72"
                />
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {certificateStudents.map((s) => {
                  const certLink =
                    typeof window !== "undefined"
                      ? `${window.location.origin}/courses/certificate/${s.enrollmentId}`
                      : `/courses/certificate/${s.enrollmentId}`;
                  return (
                    <div
                      key={s.enrollmentId}
                      className="border border-slate-200 rounded-2xl p-4 space-y-3 bg-slate-50/50"
                    >
                      <div className="flex items-center gap-3">
                        {s.photoUrl ? (
                          <img
                            src={s.photoUrl}
                            alt={s.studentName}
                            className="w-12 h-12 rounded-full object-cover border-2 border-emerald-500"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                            {(s.studentName || "S")[0]}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 text-sm truncate">
                            {s.studentName}
                          </p>
                          <p className="text-xs text-slate-600 truncate">
                            {s.courseTitle}
                          </p>
                          <p className="text-[11px] font-semibold text-emerald-700">
                            ውጤት: {s.score ? `${s.score}/100` : "—"} ·{" "}
                            {s.certificateStatus === "issued"
                              ? `✅ ${s.certificateId}`
                              : "ዝግጁ (Issue ያድርጉ)"}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => openStudentModal(s)}
                          className="flex-1 py-2 px-3 bg-slate-900 text-white rounded-xl font-semibold"
                        >
                          ፎቶ & Issue
                        </button>
                        {s.certificateStatus === "issued" && (
                          <>
                            <a
                              href={`/courses/certificate/${s.enrollmentId}`}
                              target="_blank"
                              rel="noreferrer"
                              className="py-2 px-3 bg-emerald-600 text-white rounded-xl font-semibold"
                            >
                              🖨️ Print
                            </a>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(certLink);
                                setMsg(`📋 የሰርትፊኬት ሊንክ ተቀድቷል: ${certLink}`);
                              }}
                              className="py-2 px-3 bg-amber-100 text-amber-900 rounded-xl font-semibold"
                            >
                              📤 ላክ (Copy)
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. INSTRUCTORS, 50% REVENUE SHARE & WITHDRAWAL CONTROL */}
          {tab === "instructors" && access.isAdmin && (
            <div className="grid lg:grid-cols-3 gap-6">
              <form
                onSubmit={createInstructor}
                className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit"
              >
                <h3 className="font-bold text-slate-900 text-sm">
                  ➕ አዲስ አሰልጣኝ መመዝገቢያ
                </h3>
                <input
                  required
                  placeholder="ሙሉ ስም"
                  value={instForm.fullName}
                  onChange={(e) =>
                    setInstForm({ ...instForm, fullName: e.target.value })
                  }
                  className="w-full border rounded-lg px-3 py-2 text-xs"
                />
                <input
                  required
                  type="email"
                  placeholder="ኢሜይል"
                  value={instForm.email}
                  onChange={(e) =>
                    setInstForm({ ...instForm, email: e.target.value })
                  }
                  className="w-full border rounded-lg px-3 py-2 text-xs"
                />
                <input
                  placeholder="ስልክ"
                  value={instForm.phone}
                  onChange={(e) =>
                    setInstForm({ ...instForm, phone: e.target.value })
                  }
                  className="w-full border rounded-lg px-3 py-2 text-xs"
                />
                <input
                  required
                  type="password"
                  placeholder="Password"
                  value={instForm.password}
                  onChange={(e) =>
                    setInstForm({ ...instForm, password: e.target.value })
                  }
                  className="w-full border rounded-lg px-3 py-2 text-xs"
                />
                <select
                  value={instForm.revenueShareMode}
                  onChange={(e) =>
                    setInstForm({
                      ...instForm,
                      revenueShareMode: e.target.value as any,
                    })
                  }
                  className="w-full border rounded-lg px-3 py-2 text-xs"
                >
                  <option value="internal">
                    የተቋም አሰልጣኝ (Internal Staff)
                  </option>
                  <option value="independent_50_50">
                    የግል/ውጭ አሰልጣኝ — 50% የገቢ ድርሻ (50/50 Share)
                  </option>
                </select>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-600">
                    የሚያሰለጥናቸው ኮርሶች፦
                  </p>
                  {courses.map((c) => (
                    <label
                      key={c.id}
                      className="flex items-center gap-2 text-xs text-slate-700"
                    >
                      <input
                        type="checkbox"
                        checked={instForm.assignedCourseIds.includes(c.id)}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...instForm.assignedCourseIds, c.id]
                            : instForm.assignedCourseIds.filter(
                                (id) => id !== c.id
                              );
                          setInstForm({ ...instForm, assignedCourseIds: next });
                        }}
                      />
                      {c.titleAm}
                    </label>
                  ))}
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-emerald-600 text-white text-xs font-bold rounded-xl"
                >
                  አሰልጣኝ መዝግብ
                </button>
              </form>

              <div className="lg:col-span-2 space-y-3">
                {instructors.map((inst) => {
                  const availableShare = Math.max(
                    0,
                    Number(inst.balanceEarned || 0) -
                      Number(inst.balanceWithdrawn || 0)
                  );
                  return (
                    <div
                      key={inst.instructorId}
                      className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-bold text-slate-900 text-sm">
                            {inst.fullName}{" "}
                            <span className="text-xs text-emerald-700 font-semibold">
                              (
                              {inst.revenueShareMode === "independent_50_50"
                                ? "50% Share"
                                : "Internal"}
                              )
                            </span>
                          </p>
                          <p className="text-xs text-slate-500">
                            {inst.email} · ኮርሶች:{" "}
                            {inst.assignedCourseIds.join(", ") || "—"}
                          </p>
                        </div>

                        <div className="text-right text-xs">
                          <p className="font-bold text-emerald-700">
                            50% ድርሻ: {availableShare.toLocaleString()} ETB
                          </p>
                          {Number(inst.pendingWithdrawalAmount || 0) > 0 && (
                            <p className="text-amber-700 font-semibold">
                              ⏳ የWithdrawal ጥያቄ:{" "}
                              {Number(
                                inst.pendingWithdrawalAmount
                              ).toLocaleString()}{" "}
                              ETB
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 text-xs pt-2 border-t">
                        <button
                          type="button"
                          onClick={() =>
                            updateInstructor(inst.instructorId, {
                              canGrade: !inst.canGrade,
                            })
                          }
                          className={`px-3 py-1.5 rounded-lg font-semibold ${
                            inst.canGrade
                              ? "bg-blue-100 text-blue-800"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {inst.canGrade
                            ? "✅ ውጤት መሙላት ይችላል"
                            : "🚫 ውጤት መሙላት ተከልክሏል"}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            updateInstructor(inst.instructorId, {
                              status:
                                inst.status === "blocked"
                                  ? "active"
                                  : "blocked",
                            })
                          }
                          className={`px-3 py-1.5 rounded-lg font-semibold ${
                            inst.status === "blocked"
                              ? "bg-emerald-600 text-white"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {inst.status === "blocked"
                            ? "🔓 ፍቀድ (Activate)"
                            : "🔒 ከልክል (Block)"}
                        </button>

                        {Number(inst.pendingWithdrawalAmount || 0) > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateInstructor(inst.instructorId, {
                                action: "approve_withdrawal",
                              })
                            }
                            className="px-3 py-1.5 rounded-lg font-bold bg-emerald-600 text-white"
                          >
                            ✅ Withdrawal አጽድቅ (ስልጠና ሲጠናቀቅ)
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* STUDENT MODAL: RECEIPT, 2 INSTALLMENTS, PHOTO, DYNAMIC ASSESSMENT ITEMS OUT OF 100 */}
      {selectedStudent && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setSelectedStudent(null)}
        >
          <form
            onSubmit={saveStudentUpdate}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-slate-900 text-sm">
                {selectedStudent.studentName} ({selectedStudent.enrollmentId})
              </h3>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="text-sm"
              >
                ✕
              </button>
            </div>

            {access.isAdmin && (
              <>
                {/* Receipt Viewer & Approve */}
                <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <p className="font-bold text-amber-950">
                        🧾 ደረሰኝ ({studentForm.paymentMethod || "—"}) · Ref:{" "}
                        <span className="font-mono">
                          {studentForm.transactionRef || "—"}
                        </span>
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {studentForm.receiptUrl && (
                        <a
                          href={studentForm.receiptUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1 bg-white border border-amber-400 rounded-lg font-bold"
                        >
                          🔍 ደረሰኝ ክፈት
                        </a>
                      )}
                      {studentForm.enrollmentStatus !== "approved" && (
                        <button
                          type="button"
                          onClick={() =>
                            setStudentForm({
                              ...studentForm,
                              enrollmentStatus: "approved",
                            })
                          }
                          className="px-3 py-1 bg-emerald-600 text-white rounded-lg font-bold"
                        >
                          ✅ Approve ሰልጣኝ
                        </button>
                      )}
                    </div>
                  </div>
                  {studentForm.receiptUrl && (
                    <img
                      src={studentForm.receiptUrl}
                      alt="Receipt"
                      className="max-h-40 rounded-lg object-contain bg-white border w-full"
                    />
                  )}
                </div>

                {/* Profile Photo + Name + Dates */}
                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="font-semibold block mb-1">
                      ሙሉ ስም (English - Certificate)
                    </label>
                    <input
                      value={studentForm.studentName || ""}
                      onChange={(e) =>
                        setStudentForm({
                          ...studentForm,
                          studentName: e.target.value,
                        })
                      }
                      className="w-full border rounded-lg px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">
                      የሰልጣኝ ፕሮፋይል ፎቶ URL (ለሰርትፊኬት)
                    </label>
                    <input
                      placeholder="https://..."
                      value={studentForm.photoUrl || ""}
                      onChange={(e) =>
                        setStudentForm({
                          ...studentForm,
                          photoUrl: e.target.value,
                        })
                      }
                      className="w-full border rounded-lg px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">
                      የሚጀምርበት ቀን (Start Date)
                    </label>
                    <input
                      type="date"
                      value={String(studentForm.startDate || "").slice(0, 10)}
                      onChange={(e) =>
                        setStudentForm({
                          ...studentForm,
                          startDate: e.target.value,
                        })
                      }
                      className="w-full border rounded-lg px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">
                      የሚጨርስበት ቀን (End Date)
                    </label>
                    <input
                      type="date"
                      value={String(studentForm.endDate || "").slice(0, 10)}
                      onChange={(e) =>
                        setStudentForm({
                          ...studentForm,
                          endDate: e.target.value,
                        })
                      }
                      className="w-full border rounded-lg px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">
                      የምዝገባ ሁኔታ
                    </label>
                    <select
                      value={studentForm.enrollmentStatus || "pending"}
                      onChange={(e) =>
                        setStudentForm({
                          ...studentForm,
                          enrollmentStatus: e.target.value,
                        })
                      }
                      className="w-full border rounded-lg px-3 py-2"
                    >
                      <option value="pending">Pending</option>
                      <option value="approved">Approved</option>
                      <option value="completed">
                        Completed (Expired & Ready for Certificate)
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">
                      ሰርትፊኬት ሁኔታ
                    </label>
                    <select
                      value={studentForm.certificateStatus || "pending"}
                      onChange={(e) =>
                        setStudentForm({
                          ...studentForm,
                          certificateStatus: e.target.value,
                        })
                      }
                      className="w-full border rounded-lg px-3 py-2"
                    >
                      <option value="pending">Pending</option>
                      <option value="issued">🏆 Issued</option>
                    </select>
                  </div>
                </div>

                {/* 2 Installments */}
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-2 text-xs">
                  <p className="font-bold text-emerald-900">
                    💳 የ2 ጊዜ ክፍያ (ጠቅላላ:{" "}
                    {Number(studentForm.totalFee || 0).toLocaleString()} ETB)
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block mb-1">1ኛ ክፍያ (ETB)</label>
                      <input
                        type="number"
                        value={studentForm.installment1 ?? 0}
                        onChange={(e) =>
                          setStudentForm({
                            ...studentForm,
                            installment1: Number(e.target.value),
                          })
                        }
                        className="w-full border rounded bg-white px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block mb-1">2ኛ ክፍያ (ETB)</label>
                      <input
                        type="number"
                        value={studentForm.installment2 ?? 0}
                        onChange={(e) =>
                          setStudentForm({
                            ...studentForm,
                            installment2: Number(e.target.value),
                          })
                        }
                        className="w-full border rounded bg-white px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                  <p className="font-bold text-slate-800">
                    ቀሪ ብር:{" "}
                    {Math.max(
                      0,
                      Number(studentForm.totalFee || 0) -
                        (Number(studentForm.installment1 || 0) +
                          Number(studentForm.installment2 || 0))
                    ).toLocaleString()}{" "}
                    ETB
                  </p>
                </div>
              </>
            )}

            {/* Dynamic Assessments -> Auto Score out of 100 */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <p className="font-bold text-slate-900">
                  📝 የፈተና/ምዘና ውጤቶች (በራሱ ከ100 ይሰላል)
                </p>
                <span className="px-3 py-1 rounded-full bg-emerald-600 text-white font-extrabold">
                  Score: {computedScore.score}/100 ({computedScore.grade || "—"})
                </span>
              </div>

              <div className="space-y-2">
                {assessments.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="grid grid-cols-12 gap-2 items-center bg-white p-2 rounded-lg border"
                  >
                    <input
                      value={item.title}
                      onChange={(e) => {
                        const copy = [...assessments];
                        copy[idx] = { ...item, title: e.target.value };
                        setAssessments(copy);
                      }}
                      className="col-span-5 border rounded px-2 py-1"
                    />
                    <input
                      type="number"
                      value={item.earned}
                      onChange={(e) => {
                        const copy = [...assessments];
                        copy[idx] = {
                          ...item,
                          earned: Number(e.target.value),
                        };
                        setAssessments(copy);
                      }}
                      className="col-span-3 border rounded px-2 py-1"
                    />
                    <span className="col-span-1 text-center font-bold">/</span>
                    <input
                      type="number"
                      value={item.maxScore}
                      onChange={(e) => {
                        const copy = [...assessments];
                        copy[idx] = {
                          ...item,
                          maxScore: Number(e.target.value),
                        };
                        setAssessments(copy);
                      }}
                      className="col-span-2 border rounded px-2 py-1"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setAssessments(assessments.filter((_, i) => i !== idx))
                      }
                      className="col-span-1 text-rose-600 font-bold"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              {/* Add new exam/test row (e.g. out of 5, 10, 15, 30, 50) */}
              <div className="grid grid-cols-12 gap-2 items-center pt-2 border-t">
                <input
                  placeholder="የፈተና ስም (ለምሳሌ Test 1 / Project)"
                  value={newExam.title}
                  onChange={(e) =>
                    setNewExam({ ...newExam, title: e.target.value })
                  }
                  className="col-span-5 border rounded bg-white px-2 py-1.5"
                />
                <input
                  type="number"
                  placeholder="የተገኘ"
                  value={newExam.earned}
                  onChange={(e) =>
                    setNewExam({ ...newExam, earned: Number(e.target.value) })
                  }
                  className="col-span-3 border rounded bg-white px-2 py-1.5"
                />
                <input
                  type="number"
                  placeholder="ከስንት (5/10/15/30/50)"
                  value={newExam.maxScore}
                  onChange={(e) =>
                    setNewExam({ ...newExam, maxScore: Number(e.target.value) })
                  }
                  className="col-span-2 border rounded bg-white px-2 py-1.5"
                />
                <button
                  type="button"
                  onClick={addAssessmentItem}
                  className="col-span-2 py-1.5 bg-slate-900 text-white rounded font-bold"
                >
                  + Add
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl"
            >
              💾 አስቀምጥ
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
