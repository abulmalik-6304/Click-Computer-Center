// src/app/admin/courses/page.tsx
"use client";

import { useEffect, useState } from "react";

export default function AdminCoursesPage() {
  const [tab, setTab] = useState<
    "courses" | "students" | "certificates" | "instructors"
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

  // Course Form
  const [editingCourse, setEditingCourse] = useState<any>(null);
  const [courseForm, setCourseForm] = useState({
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
    lessons: [] as {
      id: string;
      titleAm: string;
      titleEn: string;
      youtubeUrl: string;
      duration: string;
      isFreePreview: boolean;
    }[],
  });

  // Student Edit Modal
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [studentForm, setStudentForm] = useState<any>({});

  // New Instructor Form
  const [instForm, setInstForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    specialization: "",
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
      highlightsAm: courseForm.highlightsAm
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      highlightsEn: courseForm.highlightsEn
        .split(",")
        .map((s) => s.trim())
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
  }

  async function saveStudentUpdate(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/admin/enrollments", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(studentForm),
    });
    const data = await res.json();
    if (data.ok) {
      setMsg("✅ የተማሪው መረጃ፣ ክፍያና ውጤት ተዘምኗል!");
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
      setMsg("✅ አሰልጣኙ በተሳካ ሁኔታ ተመዝግቧል!");
      setInstForm({
        fullName: "",
        email: "",
        phone: "",
        password: "",
        specialization: "",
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
      setMsg("✅ የአሰልጣኙ ቁጥጥር ተዘምኗል!");
      loadAll();
    }
  }

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            🎓{" "}
            {access.isAdmin
              ? "የስልጠና ኮርሶች፣ ተማሪዎች እና አሰልጣኞች መቆጣጠሪያ"
              : "የአሰልጣኝ የተማሪዎች ውጤት መሙያ ክፍል"}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            ኮርሶችን፣ የዩቲዩብ ትምህርቶችን፣ የ2 ጊዜ ክፍያዎችን፣ ውጤትን እና ሰርትፊኬቶችን ያስተዳድሩ
          </p>
        </div>

        {access.isAdmin && (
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
        )}
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-slate-900 text-white text-xs font-medium">
          {msg}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {access.isAdmin && (
          <button
            type="button"
            onClick={() => setTab("courses")}
            className={`px-4 py-2 rounded-xl text-xs font-bold ${
              tab === "courses"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            📚 ኮርሶች & YouTube ({courses.length})
          </button>
        )}
        <button
          type="button"
          onClick={() => setTab("students")}
          className={`px-4 py-2 rounded-xl text-xs font-bold ${
            tab === "students"
              ? "bg-slate-900 text-white"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          👨‍🎓 ተማሪዎች፣ ክፍያ & ውጤት ({enrollments.length})
        </button>
        {access.isAdmin && (
          <>
            <button
              type="button"
              onClick={() => setTab("certificates")}
              className={`px-4 py-2 rounded-xl text-xs font-bold ${
                tab === "certificates"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              🏆 ሰርትፊኬት ዝግጅት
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
              👨‍🏫 አሰልጣኞች & ቁጥጥር ({instructors.length})
            </button>
          </>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">በመጫን ላይ...</p>
      ) : (
        <>
          {/* TAB 1: COURSES & YOUTUBE LESSONS */}
          {tab === "courses" && access.isAdmin && (
            <div className="space-y-6">
              {editingCourse && (
                <form
                  onSubmit={saveCourse}
                  className="bg-white rounded-2xl border-2 border-emerald-400 p-6 space-y-4 shadow-sm"
                >
                  <div className="flex justify-between items-center">
                    <h2 className="font-bold text-slate-900">
                      {editingCourse === "new"
                        ? "➕ አዲስ ኮርስ መመዝገቢያ"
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
                      <label className="font-semibold block mb-1">
                        Icon (Emoji)
                      </label>
                      <input
                        value={courseForm.icon}
                        onChange={(e) =>
                          setCourseForm({ ...courseForm, icon: e.target.value })
                        }
                        className="w-full border rounded-lg px-3 py-2"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="font-semibold block mb-1">
                        መግለጫ (አማርኛ)
                      </label>
                      <textarea
                        rows={2}
                        value={courseForm.descriptionAm}
                        onChange={(e) =>
                          setCourseForm({
                            ...courseForm,
                            descriptionAm: e.target.value,
                          })
                        }
                        className="w-full border rounded-lg px-3 py-2"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="font-semibold block mb-1">
                        Description (English)
                      </label>
                      <textarea
                        rows={2}
                        value={courseForm.descriptionEn}
                        onChange={(e) =>
                          setCourseForm({
                            ...courseForm,
                            descriptionEn: e.target.value,
                          })
                        }
                        className="w-full border rounded-lg px-3 py-2"
                      />
                    </div>
                  </div>

                  {/* YouTube Video Lessons Builder */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-slate-800">
                        🎥 የዩቲዩብ ትምህርት ቪዲዮ ሊንኮች (YouTube Lessons)
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setCourseForm({
                            ...courseForm,
                            lessons: [
                              ...courseForm.lessons,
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

                    {courseForm.lessons.map((lesson, idx) => (
                      <div
                        key={lesson.id || idx}
                        className="grid sm:grid-cols-12 gap-2 bg-white p-3 rounded-lg border text-xs items-center"
                      >
                        <input
                          placeholder="ርዕስ (አማርኛ)"
                          value={lesson.titleAm}
                          onChange={(e) => {
                            const copy = [...courseForm.lessons];
                            copy[idx] = { ...lesson, titleAm: e.target.value };
                            setCourseForm({ ...courseForm, lessons: copy });
                          }}
                          className="sm:col-span-3 border rounded px-2 py-1.5"
                        />
                        <input
                          placeholder="Title (English)"
                          value={lesson.titleEn}
                          onChange={(e) => {
                            const copy = [...courseForm.lessons];
                            copy[idx] = { ...lesson, titleEn: e.target.value };
                            setCourseForm({ ...courseForm, lessons: copy });
                          }}
                          className="sm:col-span-3 border rounded px-2 py-1.5"
                        />
                        <input
                          placeholder="https://youtube.com/watch?v=..."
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
                        <label className="sm:col-span-1 flex items-center gap-1 text-[11px]">
                          <input
                            type="checkbox"
                            checked={lesson.isFreePreview}
                            onChange={(e) => {
                              const copy = [...courseForm.lessons];
                              copy[idx] = {
                                ...lesson,
                                isFreePreview: e.target.checked,
                              };
                              setCourseForm({ ...courseForm, lessons: copy });
                            }}
                          />
                          Free
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const copy = courseForm.lessons.filter(
                              (_, i) => i !== idx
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
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl"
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
                      ✏️ አስተካክል & YouTube ሊንክ ጨምር
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2 & 3: STUDENTS, 2-INSTALLMENT PAYMENT, SCORES & CERTIFICATES */}
          {(tab === "students" || tab === "certificates") && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b text-slate-600">
                  <tr>
                    <th className="p-3">ተማሪ</th>
                    <th className="p-3">ኮርስ</th>
                    <th className="p-3">1ኛ ክፍያ</th>
                    <th className="p-3">2ኛ ክፍያ</th>
                    <th className="p-3">ቀሪ ብር</th>
                    <th className="p-3">ውጤት</th>
                    <th className="p-3">ሰርትፊኬት</th>
                    <th className="p-3">እርምጃ</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {enrollments.map((s) => (
                    <tr key={s.enrollmentId} className="hover:bg-slate-50">
                      <td className="p-3">
                        <p className="font-bold text-slate-900">
                          {s.studentName}
                        </p>
                        <p className="text-slate-500">
                          {s.phone} · {s.email}
                        </p>
                      </td>
                      <td className="p-3 font-medium">{s.courseTitle}</td>
                      <td className="p-3">
                        {Number(s.installment1).toLocaleString()} ETB
                      </td>
                      <td className="p-3">
                        {Number(s.installment2).toLocaleString()} ETB
                      </td>
                      <td className="p-3 font-bold">
                        <span
                          className={
                            Number(s.remainingBalance) > 0
                              ? "text-rose-600"
                              : "text-emerald-600"
                          }
                        >
                          {Number(s.remainingBalance).toLocaleString()} ETB
                        </span>
                      </td>
                      <td className="p-3 font-bold">
                        {s.score ? `${s.score}/100 (${s.grade})` : "—"}
                      </td>
                      <td className="p-3">
                        {s.certificateStatus === "issued" ? (
                          <a
                            href={`/courses/certificate/${s.enrollmentId}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-700 font-bold underline"
                          >
                            🏆 {s.certificateId}
                          </a>
                        ) : (
                          <span className="text-slate-400">በሂደት ላይ</span>
                        )}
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

          {/* TAB 4: INSTRUCTORS & ADMIN CONTROL */}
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
                  placeholder="ኢሜይል (መግቢያ)"
                  value={instForm.email}
                  onChange={(e) =>
                    setInstForm({ ...instForm, email: e.target.value })
                  }
                  className="w-full border rounded-lg px-3 py-2 text-xs"
                />
                <input
                  placeholder="ስልክ ቁጥር"
                  value={instForm.phone}
                  onChange={(e) =>
                    setInstForm({ ...instForm, phone: e.target.value })
                  }
                  className="w-full border rounded-lg px-3 py-2 text-xs"
                />
                <input
                  required
                  type="password"
                  placeholder="የይለፍ ቃል (Password)"
                  value={instForm.password}
                  onChange={(e) =>
                    setInstForm({ ...instForm, password: e.target.value })
                  }
                  className="w-full border rounded-lg px-3 py-2 text-xs"
                />
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-600">
                    የሚያሰለጥናቸው ኮርሶች ይምረጡ፦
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
                {instructors.map((inst) => (
                  <div
                    key={inst.instructorId}
                    className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-slate-900 text-sm">
                        {inst.fullName}{" "}
                        <span className="text-xs text-slate-500">
                          ({inst.instructorId})
                        </span>
                      </p>
                      <p className="text-xs text-slate-500">
                        {inst.email} · {inst.phone}
                      </p>
                      <p className="text-xs text-emerald-700 mt-1">
                        ኮርሶች:{" "}
                        {inst.assignedCourseIds.join(", ") || "ያልተመደበ"}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs">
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
                              inst.status === "blocked" ? "active" : "blocked",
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
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* STUDENT EDIT MODAL (2-Installment Payment, Score, Certificate Profile) */}
      {selectedStudent && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setSelectedStudent(null)}
        >
          <form
            onSubmit={saveStudentUpdate}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-slate-900">
                {access.isAdmin
                  ? `የተማሪ ፕሮፋይል፣ ክፍያና ሰርትፊኬት (${selectedStudent.enrollmentId})`
                  : `የተማሪ ውጤት መሙያ (${selectedStudent.studentName})`}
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
                      ሙሉ ስም (አማርኛ)
                    </label>
                    <input
                      value={studentForm.studentNameAm || ""}
                      onChange={(e) =>
                        setStudentForm({
                          ...studentForm,
                          studentNameAm: e.target.value,
                        })
                      }
                      className="w-full border rounded-lg px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">
                      መታወቂያ / መለያ ቁጥር
                    </label>
                    <input
                      value={studentForm.nationalIdOrCode || ""}
                      onChange={(e) =>
                        setStudentForm({
                          ...studentForm,
                          nationalIdOrCode: e.target.value,
                        })
                      }
                      className="w-full border rounded-lg px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">
                      የምዝገባ ሁኔታ (Status)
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
                      <option value="approved">Approved (Videos Unlocked)</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                </div>

                {/* 2-Installment Payment Box */}
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-2 text-xs">
                  <p className="font-bold text-emerald-900">
                    💳 የሁለት ጊዜ ክፍያ መቆጣጠሪያ (ጠቅላላ:{" "}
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

            {/* Score & Certificate */}
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">
                  ውጤት (Score ከ100)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={studentForm.score || ""}
                  onChange={(e) =>
                    setStudentForm({ ...studentForm, score: e.target.value })
                  }
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>
              {access.isAdmin && (
                <div>
                  <label className="font-semibold block mb-1">
                    የሰርትፊኬት ሁኔታ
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
                    <option value="pending">Pending (ገና አልተሰጠም)</option>
                    <option value="issued">🏆 Issued (ሰርትፊኬት ስጥ)</option>
                  </select>
                </div>
              )}
              <div className="sm:col-span-2">
                <label className="font-semibold block mb-1">
                  የአሰልጣኝ አስተያየት (Remark)
                </label>
                <input
                  value={studentForm.instructorRemark || ""}
                  onChange={(e) =>
                    setStudentForm({
                      ...studentForm,
                      instructorRemark: e.target.value,
                    })
                  }
                  className="w-full border rounded-lg px-3 py-2"
                />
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
