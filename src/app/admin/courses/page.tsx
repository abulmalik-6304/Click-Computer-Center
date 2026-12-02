// src/app/admin/courses/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  calculateScoreOutOf100,
  type AssessmentItem,
} from "@/lib/training-engine";

export default function AdminCoursesPage() {
  const [tab, setTab] = useState<
    "courses" | "students" | "instructors" | "revenue" | "certificates"
  >("students");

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
  const [studentFilter, setStudentFilter] = useState<
    "all" | "pending" | "approved" | "blocked" | "completed"
  >("all");

  // Batch Class Start Date & SMS Notification for a Course
  const [batchCourseId, setBatchCourseId] = useState("");
  const [batchStartDate, setBatchStartDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [batchEndDate, setBatchEndDate] = useState("");
  const [batchSmsNote, setBatchSmsNote] = useState("");
  const [sendingBatch, setSendingBatch] = useState(false);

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
    gradient: "from-slate-900 to-orange-600",
    highlightsAm: "",
    highlightsEn: "",
    lessons: [],
  });

  // Student Detail / Edit Modal
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [studentForm, setStudentForm] = useState<any>({});
  const [assessments, setAssessments] = useState<AssessmentItem[]>([]);
  const [newExam, setNewExam] = useState({
    title: "Quiz / Test",
    earned: 0,
    maxScore: 10,
  });

  // Instructor Detail Modal
  const [selectedInstructor, setSelectedInstructor] = useState<any>(null);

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
      const enrRes = await fetch("/api/admin/enrollments", {
        cache: "no-store",
      });
      const enrData = await enrRes.json();
      if (Array.isArray(enrData.enrollments)) {
        setEnrollments(enrData.enrollments);
      }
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
        if (Array.isArray(cData.courses)) {
          setCourses(cData.courses);
          if (!batchCourseId && cData.courses[0]?.id) {
            setBatchCourseId(cData.courses[0].id);
          }
        }
        if (Array.isArray(iData.instructors)) {
          setInstructors(iData.instructors);
        }
      }
    } catch {}
    setLoading(false);
  }

  useEffect(() => {
    loadAll();
  }, []);

  function getCertificateUrl(enrollmentId: string) {
    if (typeof window === "undefined") {
      return `/courses/certificate/${enrollmentId}`;
    }
    return `${window.location.origin}/courses/certificate/${enrollmentId}`;
  }

  function triggerSmsIntent(phone: string, messageText: string) {
    const cleanPhone = String(phone || "").replace(/[^\d+]/g, "");
    if (!cleanPhone) {
      setMsg("⚠️ የተማሪው ስልክ ቁጥር አልተመዘገበም።");
      return;
    }
    if (typeof window !== "undefined") {
      window.open(
        `sms:${cleanPhone}?body=${encodeURIComponent(messageText)}`,
        "_blank"
      );
    }
  }

  async function applyBatchStartDateAndSms(e: React.FormEvent) {
    e.preventDefault();
    if (!batchCourseId || !batchStartDate) return;
    setSendingBatch(true);
    setMsg("");

    const targetStudents = enrollments.filter(
      (s) =>
        s.courseId === batchCourseId &&
        s.enrollmentStatus !== "blocked" &&
        s.enrollmentStatus !== "completed"
    );

    const courseObj = courses.find((c) => c.id === batchCourseId);
    const courseLabel =
      courseObj?.titleAm || courseObj?.titleEn || batchCourseId;

    try {
      for (const s of targetStudents) {
        const noteText =
          batchSmsNote.trim() ||
          `ክሊክ ኮምፒውተር ሴንተር: የ "${courseLabel}" ስልጠና የሚጀምርበት ቀን ${batchStartDate} ነው። በዳሽቦርድዎ ላይ ይከታተሉ።`;

        await fetch("/api/admin/enrollments", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...s,
            startDate: batchStartDate,
            endDate: batchEndDate || s.endDate || "",
            instructorRemark: noteText,
          }),
        });
      }

      const phones = targetStudents
        .map((s) => s.phone)
        .filter(Boolean)
        .join(",");
      const smsBody =
        batchSmsNote.trim() ||
        `Click Computer Center: "${courseLabel}" training starts on ${batchStartDate}. Please check your student dashboard.`;

      if (phones && typeof window !== "undefined") {
        window.open(
          `sms:${phones}?body=${encodeURIComponent(smsBody)}`,
          "_blank"
        );
      }

      setMsg(
        `✅ ለ ${targetStudents.length} ሰልጣኞች የስልጠና መጀመሪያ ቀን (${batchStartDate}) በዳሽቦርዳቸው ተመዝግቧል፤ SMS መልዕክትም ተዘጋጅቷል።`
      );
      await loadAll();
    } catch (err: any) {
      setMsg(`❌ ${err.message || "Error updating batch start date"}`);
    } finally {
      setSendingBatch(false);
    }
  }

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
        gradient: "from-slate-900 to-orange-600",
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
      gradient: c.gradient || "from-slate-900 to-orange-600",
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
    setStudentForm({
      ...s,
      enrolledDate:
        s.enrolledDate || String(s.enrolledAt || "").slice(0, 10) || "",
    });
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

  async function quickStudentAction(s: any, nextStatus: "approved" | "blocked") {
    const today = new Date().toISOString().slice(0, 10);
    const totalPaid =
      nextStatus === "approved" && Number(s.paidAmount || 0) <= 0
        ? Number(s.totalFee || 0)
        : Number(s.paidAmount || 0);
    const inst1 =
      nextStatus === "approved" && Number(s.installment1 || 0) <= 0
        ? totalPaid
        : Number(s.installment1 || 0);

    const res = await fetch("/api/admin/enrollments", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...s,
        enrollmentStatus: nextStatus,
        paymentStatus: nextStatus === "approved" ? "paid" : s.paymentStatus,
        installment1: inst1,
        paidAmount: totalPaid,
        remainingBalance: Math.max(0, Number(s.totalFee || 0) - totalPaid),
        enrolledDate:
          nextStatus === "approved"
            ? s.enrolledDate || String(s.enrolledAt || "").slice(0, 10) || today
            : s.enrolledDate,
      }),
    });
    const data = await res.json();
    if (data.ok) {
      setMsg(
        nextStatus === "approved"
          ? `✅ ${s.studentName} ክፍያው ተረጋግጦ ጸድቋል፤ የተመዘገበበት ቀን (${today}) ተመዝግቧል።`
          : `🚫 ${s.studentName} ተታግዷል (መማር/መሰልጠን አይችልም)።`
      );
      loadAll();
    } else {
      setMsg(`❌ ${data.error || "Failed"}`);
    }
  }

  async function saveStudentUpdate(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const today = new Date().toISOString().slice(0, 10);
    const isApproving =
      studentForm.enrollmentStatus === "approved" ||
      studentForm.enrollmentStatus === "completed";

    const payload = {
      ...studentForm,
      enrolledDate: isApproving
        ? studentForm.enrolledDate ||
          String(studentForm.enrolledAt || "").slice(0, 10) ||
          today
        : studentForm.enrolledDate,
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
      setMsg("✅ የተማሪው ሙሉ መረጃ፣ ክፍያ፣ ውጤት እና ሰርትፊኬት ተቀምጧል!");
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
      setMsg("✅ የአሰልጣኙ ሁኔታ ተዘምኗል!");
      loadAll();
    } else {
      setMsg(`❌ ${data.error || "Failed"}`);
    }
  }

  const filteredStudents = useMemo(() => {
    return enrollments.filter((s) => {
      if (studentFilter === "all") return true;
      if (studentFilter === "pending") {
        return !s.enrollmentStatus || s.enrollmentStatus === "pending";
      }
      return s.enrollmentStatus === studentFilter;
    });
  }, [enrollments, studentFilter]);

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

  const certificateStudents = useMemo(() => {
    const q = certSearch.trim().toLowerCase();
    return enrollments.filter((s) => {
      const fullyPaid =
        Number(s.remainingBalance || 0) <= 0 && Number(s.paidAmount || 0) > 0;
      const eligible =
        s.enrollmentStatus === "completed" ||
        s.certificateStatus === "issued" ||
        fullyPaid;
      if (!eligible) return false;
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

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header aligned with Click Computer Brand (Deep Slate + Orange + Emerald) */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-orange-950 text-white p-5 border border-orange-500/30 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-block px-3 py-0.5 rounded-full text-[11px] font-bold bg-orange-500 text-white">
            Click Computer · Training & Courses
          </span>
          <h1 className="text-2xl font-bold mt-1.5">
            🎓{" "}
            {access.isAdmin
              ? "Courses & Training Control Center"
              : `የአሰልጣኝ ዳሽቦርድ — ${access.instructor?.name || ""}`}
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            {access.isAdmin
              ? "አሰልጣኞችን ማጽደቅ/መከልከል፣ የተማሪዎች ክፍያና ማገድ፣ የስልጠና መጀመሪያ ቀን & SMS፣ ሰርትፊኬት ሊንክ እና ፕሪንት"
              : "የተመደቡልዎትን ተማሪዎች ውጤት ከ100 ያስሉ"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/15"
          >
            🖨️ ገጹን ፕሪንት አድርግ
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("courses");
              startEditCourse();
            }}
            className="px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl"
          >
            ➕ አዲስ ኮርስ ጨምር
          </button>
        </div>
      </div>

      {msg && (
        <div className="p-3.5 rounded-xl bg-slate-900 text-white text-xs font-medium border border-orange-500/40">
          {msg}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setTab("students")}
          className={`px-4 py-2 rounded-xl text-xs font-bold ${
            tab === "students"
              ? "bg-orange-500 text-white"
              : "bg-white text-slate-700 border border-slate-200"
          }`}
        >
          👨‍🎓 ተማሪዎች & ክፍያ ({enrollments.length})
        </button>
        {access.isAdmin && (
          <>
            <button
              type="button"
              onClick={() => setTab("instructors")}
              className={`px-4 py-2 rounded-xl text-xs font-bold ${
                tab === "instructors"
                  ? "bg-orange-500 text-white"
                  : "bg-white text-slate-700 border border-slate-200"
              }`}
            >
              👨‍🏫 አሰልጣኞች & ማጽደቅ ({instructors.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("courses")}
              className={`px-4 py-2 rounded-xl text-xs font-bold ${
                tab === "courses"
                  ? "bg-orange-500 text-white"
                  : "bg-white text-slate-700 border border-slate-200"
              }`}
            >
              📚 ኮርሶች & YouTube ({courses.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("revenue")}
              className={`px-4 py-2 rounded-xl text-xs font-bold ${
                tab === "revenue"
                  ? "bg-orange-500 text-white"
                  : "bg-white text-slate-700 border border-slate-200"
              }`}
            >
              💰 የኮርስ ገቢ ሪፖርት
            </button>
            <button
              type="button"
              onClick={() => setTab("certificates")}
              className={`px-4 py-2 rounded-xl text-xs font-bold ${
                tab === "certificates"
                  ? "bg-orange-500 text-white"
                  : "bg-white text-slate-700 border border-slate-200"
              }`}
            >
              🏆 ሰርትፊኬት & መላክ ({certificateStudents.length})
            </button>
          </>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">በመጫን ላይ...</p>
      ) : (
        <>
          {/* 1. STUDENTS, PAYMENT APPROVAL, BLOCKING, START DATE & SMS */}
          {tab === "students" && (
            <div className="space-y-4">
              {access.isAdmin && (
                <form
                  onSubmit={applyBatchStartDateAndSms}
                  className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
                >
                  <p className="text-xs font-bold text-slate-900">
                    📅 በቂ ተማሪ ሲመዘገብ የስልጠና መጀመሪያ ቀን አሳውቅ (በዳሽቦርድ እና በSMS)
                  </p>
                  <div className="grid sm:grid-cols-4 gap-3 text-xs">
                    <select
                      value={batchCourseId}
                      onChange={(e) => setBatchCourseId(e.target.value)}
                      className="border border-slate-300 rounded-xl px-3 py-2 bg-white"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.titleAm || c.titleEn}
                        </option>
                      ))}
                    </select>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-0.5">
                        የሚጀምርበት ቀን (Start Date)
                      </label>
                      <input
                        type="date"
                        required
                        value={batchStartDate}
                        onChange={(e) => setBatchStartDate(e.target.value)}
                        className="w-full border border-slate-300 rounded-xl px-3 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-0.5">
                        የሚጨርስበት ቀን (End Date - Optional)
                      </label>
                      <input
                        type="date"
                        value={batchEndDate}
                        onChange={(e) => setBatchEndDate(e.target.value)}
                        className="w-full border border-slate-300 rounded-xl px-3 py-1.5"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={sendingBatch}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl px-4 py-2"
                    >
                      {sendingBatch
                        ? "በማስተላለፍ ላይ..."
                        : "📢 ቀን አሳውቅ & SMS ላክ"}
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="ተጨማሪ የSMS መልዕክት (ባዶ ከተወ በራሱ የመጀመሪያ ቀን መልዕክት ይልካል)..."
                    value={batchSmsNote}
                    onChange={(e) => setBatchSmsNote(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
                  />
                </form>
              )}

              {/* Filter Pills */}
              <div className="flex flex-wrap gap-2 text-xs">
                {(
                  [
                    ["all", "ሁሉም"],
                    ["pending", "⏳ በመጠባበቅ ላይ"],
                    ["approved", "✅ የጸደቁ"],
                    ["blocked", "🚫 የታገዱ"],
                    ["completed", "🏁 ያጠናቀቁ"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setStudentFilter(key)}
                    className={`px-3 py-1.5 rounded-full font-bold ${
                      studentFilter === key
                        ? "bg-slate-900 text-white"
                        : "bg-white text-slate-600 border"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Students Table */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b text-slate-600">
                    <tr>
                      <th className="p-3">ሰልጣኝ</th>
                      <th className="p-3">ኮርስ & ቀናት</th>
                      <th className="p-3">ክፍያ & ቀሪ</th>
                      <th className="p-3">ሁኔታ</th>
                      <th className="p-3">ውጤት (/100)</th>
                      <th className="p-3">እርምጃ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filteredStudents.map((s) => {
                      const isBlocked = s.enrollmentStatus === "blocked";
                      const isApproved =
                        s.enrollmentStatus === "approved" ||
                        s.enrollmentStatus === "completed";
                      const enrolledDateDisplay =
                        s.enrolledDate ||
                        String(s.enrolledAt || "").slice(0, 10) ||
                        "—";

                      return (
                        <tr
                          key={s.enrollmentId}
                          className="hover:bg-orange-50/40 transition"
                        >
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() => openStudentModal(s)}
                              className="text-left group flex items-center gap-2.5"
                            >
                              {s.photoUrl ? (
                                <img
                                  src={s.photoUrl}
                                  alt={s.studentName}
                                  className="w-9 h-9 rounded-full object-cover border"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-700">
                                  {(s.studentName || "S")[0]}
                                </div>
                              )}
                              <div>
                                <p className="font-bold text-slate-900 group-hover:text-orange-600 underline decoration-dotted">
                                  {s.studentName}
                                </p>
                                <p className="text-slate-500">{s.phone}</p>
                              </div>
                            </button>
                          </td>
                          <td className="p-3">
                            <p className="font-semibold text-slate-900">
                              {s.courseTitle}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              ተመዘገበ: <strong>{enrolledDateDisplay}</strong> ·
                              ይጀምራል: <strong>{s.startDate || "—"}</strong>
                            </p>
                          </td>
                          <td className="p-3">
                            <span className="font-bold text-emerald-700">
                              {Number(s.paidAmount || 0).toLocaleString()}
                            </span>{" "}
                            / {Number(s.totalFee || 0).toLocaleString()} ETB
                            <br />
                            <span className="text-[11px] text-rose-600 font-semibold">
                              ቀሪ:{" "}
                              {Number(s.remainingBalance || 0).toLocaleString()}{" "}
                              ETB
                            </span>
                          </td>
                          <td className="p-3">
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold ${
                                isBlocked
                                  ? "bg-rose-100 text-rose-800"
                                  : isApproved
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {isBlocked
                                ? "🚫 የታገደ (መማር አይችልም)"
                                : s.enrollmentStatus || "pending"}
                            </span>
                          </td>
                          <td className="p-3 font-bold text-slate-900">
                            {s.score
                              ? `${s.score}/100 (${s.grade || ""})`
                              : "—"}
                          </td>
                          <td className="p-3 space-y-1">
                            <div className="flex flex-wrap gap-1">
                              <button
                                type="button"
                                onClick={() => openStudentModal(s)}
                                className="px-2.5 py-1 bg-slate-900 text-white rounded-lg font-semibold"
                              >
                                🔍 ዲቴል / አስተካክል
                              </button>
                              {access.isAdmin && !isApproved && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    quickStudentAction(s, "approved")
                                  }
                                  className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg font-bold"
                                >
                                  ✅ ክፍያ አጽድቅ
                                </button>
                              )}
                              {access.isAdmin && !isBlocked && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    quickStudentAction(s, "blocked")
                                  }
                                  className="px-2.5 py-1 bg-rose-100 text-rose-700 rounded-lg font-bold"
                                >
                                  🚫 አግድ
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  triggerSmsIntent(
                                    s.phone,
                                    `ክሊክ ኮምፒውተር ሴንተር: ሰላም ${s.studentName}፣ የ "${s.courseTitle}" ስልጠና የሚጀምርበት ቀን ${s.startDate || "በቅርቡ"} ነው።`
                                  )
                                }
                                className="px-2.5 py-1 bg-orange-100 text-orange-800 rounded-lg font-bold"
                              >
                                📱 SMS
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 2. INSTRUCTORS: APPROVE / BLOCK / DETAIL / 50% SHARE */}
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
                      {c.titleAm || c.titleEn}
                    </label>
                  ))}
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl"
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
                  const isActive = inst.status === "active";
                  const isBlocked = inst.status === "blocked";

                  return (
                    <div
                      key={inst.instructorId}
                      className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedInstructor(inst)}
                          className="text-left group flex items-center gap-3"
                        >
                          {inst.photoUrl ? (
                            <img
                              src={inst.photoUrl}
                              alt={inst.fullName}
                              className="w-11 h-11 rounded-full object-cover border"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-full bg-orange-100 text-orange-800 flex items-center justify-center font-bold">
                              {(inst.fullName || "I")[0]}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-slate-900 text-sm group-hover:text-orange-600 underline decoration-dotted">
                              {inst.fullName}{" "}
                              <span className="ml-1 text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                                {inst.status || "pending_approval"}
                              </span>
                            </p>
                            <p className="text-xs text-slate-500">
                              {inst.email} · {inst.phone || "—"} ·{" "}
                              {inst.revenueShareMode === "independent_50_50"
                                ? "50% Share"
                                : "Internal"}
                            </p>
                          </div>
                        </button>

                        <div className="text-right text-xs">
                          <p className="font-bold text-emerald-700">
                            50% ድርሻ: {availableShare.toLocaleString()} ETB
                          </p>
                          {Number(inst.pendingWithdrawalAmount || 0) > 0 && (
                            <p className="text-amber-700 font-semibold">
                              ⏳ Withdrawal:{" "}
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
                          onClick={() => setSelectedInstructor(inst)}
                          className="px-3 py-1.5 rounded-lg font-semibold bg-slate-900 text-white"
                        >
                          🔍 ዲቴል / ፕሪንት
                        </button>

                        {!isActive && (
                          <button
                            type="button"
                            onClick={() =>
                              updateInstructor(inst.instructorId, {
                                status: "active",
                              })
                            }
                            className="px-3 py-1.5 rounded-lg font-bold bg-emerald-600 text-white"
                          >
                            ✅ አጽድቅ (Approve)
                          </button>
                        )}

                        {!isBlocked && (
                          <button
                            type="button"
                            onClick={() =>
                              updateInstructor(inst.instructorId, {
                                status: "blocked",
                              })
                            }
                            className="px-3 py-1.5 rounded-lg font-bold bg-rose-100 text-rose-700"
                          >
                            🚫 ከልክል (Block)
                          </button>
                        )}

                        {Number(inst.pendingWithdrawalAmount || 0) > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateInstructor(inst.instructorId, {
                                action: "approve_withdrawal",
                              })
                            }
                            className="px-3 py-1.5 rounded-lg font-bold bg-orange-500 text-white"
                          >
                            💸 Withdrawal አጽድቅ
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. COURSES & YOUTUBE */}
          {tab === "courses" && (
            <div className="space-y-6">
              {editingCourse && (
                <form
                  onSubmit={saveCourse}
                  className="bg-white rounded-2xl border-2 border-orange-400 p-6 space-y-4 shadow-sm"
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
                          setCourseForm({
                            ...courseForm,
                            titleAm: e.target.value,
                          })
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
                          setCourseForm({
                            ...courseForm,
                            titleEn: e.target.value,
                          })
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
                  </div>

                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-orange-500 text-white text-xs font-bold rounded-xl"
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
                        <span className="text-xs font-bold text-orange-700 bg-orange-50 px-2.5 py-1 rounded-full">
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
                      ✏️ አስተካክል
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. REVENUE REPORT BY COURSE */}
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
                      <th className="p-3">ጠቅላላ ክፍያ</th>
                      <th className="p-3">የተሰበሰበ ገቢ</th>
                      <th className="p-3">ቀሪ ክፍያ</th>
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

          {/* 5. CERTIFICATES: SEARCH, PRINT, COPY & SEND LINK */}
          {tab === "certificates" && access.isAdmin && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-bold text-slate-900 text-base">
                  🏆 ሰርትፊኬት ዝግጅት፣ ፕሪንት እና መላኪያ
                </h2>
                <input
                  type="search"
                  placeholder="🔍 በሰልጣኝ ስም፣ ስልክ ወይም ኮርስ ፈልግ..."
                  value={certSearch}
                  onChange={(e) => setCertSearch(e.target.value)}
                  className="border border-slate-300 rounded-xl px-3.5 py-2 text-xs w-full sm:w-72"
                />
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {certificateStudents.map((s) => {
                  const certLink = getCertificateUrl(s.enrollmentId);
                  return (
                    <div
                      key={s.enrollmentId}
                      className="border border-slate-200 rounded-2xl p-4 space-y-3 bg-slate-50/60"
                    >
                      <div className="flex items-center gap-3">
                        {s.photoUrl ? (
                          <img
                            src={s.photoUrl}
                            alt={s.studentName}
                            className="w-12 h-12 rounded-full object-cover border-2 border-orange-500"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-orange-100 text-orange-800 flex items-center justify-center font-bold">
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
                              : "ዝግጁ"}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 text-xs">
                        <button
                          type="button"
                          onClick={() => openStudentModal(s)}
                          className="py-1.5 px-2.5 bg-slate-900 text-white rounded-lg font-semibold"
                        >
                          ፎቶ & Issue
                        </button>
                        <a
                          href={`/courses/certificate/${s.enrollmentId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="py-1.5 px-2.5 bg-emerald-600 text-white rounded-lg font-semibold"
                        >
                          🖨️ Print
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(certLink);
                            setMsg(`📋 ሊንክ ተቀድቷል: ${certLink}`);
                          }}
                          className="py-1.5 px-2.5 bg-slate-200 text-slate-800 rounded-lg font-semibold"
                        >
                          🔗 Copy Link
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            triggerSmsIntent(
                              s.phone,
                              `እንኳን ደስ አለዎት ${s.studentName}! የ "${s.courseTitle}" ሰርትፊኬትዎ ወጥቷል። እዚህ ይመልከቱ: ${certLink}`
                            )
                          }
                          className="py-1.5 px-2.5 bg-orange-500 text-white rounded-lg font-semibold"
                        >
                          📤 ላክ (SMS)
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* STUDENT DETAIL & EDIT MODAL */}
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
              <div className="flex items-center gap-3">
                {studentForm.photoUrl && (
                  <img
                    src={studentForm.photoUrl}
                    alt={studentForm.studentName}
                    className="w-11 h-11 rounded-full object-cover border"
                  />
                )}
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    {studentForm.studentName} ({studentForm.enrollmentId})
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {studentForm.courseTitle} · {studentForm.phone} ·{" "}
                    {studentForm.email}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-2.5 py-1 bg-slate-100 rounded-lg text-xs font-bold"
                >
                  🖨️ Print
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedStudent(null)}
                  className="text-sm px-2"
                >
                  ✕
                </button>
              </div>
            </div>

            {access.isAdmin && (
              <>
                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="font-semibold block mb-1">
                      የተመዘገበበት ቀን (Enrolled Date)
                    </label>
                    <input
                      type="date"
                      value={String(studentForm.enrolledDate || "").slice(0, 10)}
                      onChange={(e) =>
                        setStudentForm({
                          ...studentForm,
                          enrolledDate: e.target.value,
                        })
                      }
                      className="w-full border rounded-lg px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">
                      ስልጠና የሚጀምርበት ቀን (Start Date)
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
                      <option value="approved">Approved (መማር ይችላል)</option>
                      <option value="blocked">Blocked (የታገደ - መማር አይችልም)</option>
                      <option value="completed">
                        Completed (ጨርሷል - ለሰርትፊኬት)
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
                </div>
              </>
            )}

            {/* Dynamic Assessment Items -> Auto Score out of 100 */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <p className="font-bold text-slate-900">
                  📝 የፈተና ውጤቶች (በራሱ ከ100 ይሰላል)
                </p>
                <span className="px-3 py-1 rounded-full bg-orange-500 text-white font-extrabold">
                  Score: {computedScore.score}/100 ({computedScore.grade || "—"})
                </span>
              </div>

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
                      copy[idx] = { ...item, earned: Number(e.target.value) };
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
                      copy[idx] = { ...item, maxScore: Number(e.target.value) };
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

              <div className="grid grid-cols-12 gap-2 items-center pt-2 border-t">
                <input
                  placeholder="የፈተና ስም"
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
                  placeholder="ከስንት"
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
              className="w-full py-3 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl"
            >
              💾 አስቀምጥ
            </button>
          </form>
        </div>
      )}

      {/* INSTRUCTOR DETAIL & PRINT MODAL */}
      {selectedInstructor && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setSelectedInstructor(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 text-xs"
          >
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-slate-900 text-sm">
                👨‍🏫 የአሰልጣኝ ዲቴል መረጃ — {selectedInstructor.fullName}
              </h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-2.5 py-1 bg-slate-100 rounded-lg font-bold"
                >
                  🖨️ Print
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedInstructor(null)}
                  className="text-sm px-2"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="space-y-2 bg-slate-50 p-4 rounded-xl border">
              <p>
                <strong>ID:</strong> {selectedInstructor.instructorId}
              </p>
              <p>
                <strong>ሙሉ ስም:</strong> {selectedInstructor.fullName}
              </p>
              <p>
                <strong>ኢሜይል:</strong> {selectedInstructor.email}
              </p>
              <p>
                <strong>ስልክ:</strong> {selectedInstructor.phone || "—"}
              </p>
              <p>
                <strong>ስፔሻላይዜሽን:</strong>{" "}
                {selectedInstructor.specialization || "—"}
              </p>
              <p>
                <strong>የአሰራር ስምምነት:</strong>{" "}
                {selectedInstructor.revenueShareMode === "independent_50_50"
                  ? "50% የገቢ ድርሻ (Independent 50/50)"
                  : "የተቋም አሰልጣኝ (Internal)"}
              </p>
              <p>
                <strong>ሁኔታ:</strong> {selectedInstructor.status}
              </p>
              <p>
                <strong>የተገኘ ድርሻ:</strong>{" "}
                {Number(selectedInstructor.balanceEarned || 0).toLocaleString()}{" "}
                ETB
              </p>
              <p>
                <strong>የወጣ ክፍያ:</strong>{" "}
                {Number(
                  selectedInstructor.balanceWithdrawn || 0
                ).toLocaleString()}{" "}
                ETB
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  updateInstructor(selectedInstructor.instructorId, {
                    status: "active",
                  });
                  setSelectedInstructor(null);
                }}
                className="flex-1 py-2.5 bg-emerald-600 text-white font-bold rounded-xl"
              >
                ✅ አጽድቅ
              </button>
              <button
                type="button"
                onClick={() => {
                  updateInstructor(selectedInstructor.instructorId, {
                    status: "blocked",
                  });
                  setSelectedInstructor(null);
                }}
                className="flex-1 py-2.5 bg-rose-600 text-white font-bold rounded-xl"
              >
                🚫 ከልክል
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
