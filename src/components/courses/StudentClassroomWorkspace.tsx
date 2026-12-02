// src/components/courses/StudentClassroomWorkspace.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  extractYouTubeId,
  getClassroomAccessState,
} from "@/lib/training-workspace";

export default function StudentClassroomWorkspace({
  enrollment,
  course,
}: {
  enrollment: any;
  course: any;
}) {
  const access = getClassroomAccessState(enrollment);

  const [materials, setMaterials] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<
    "lessons" | "tasks" | "chat" | "payment" | "profile" | "feedback"
  >(access.isOpen ? "lessons" : "payment");

  // Student Quiz / Work Answers
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [workText, setWorkText] = useState("");
  const [submittingTask, setSubmittingTask] = useState(false);

  // Chat
  const [chatText, setChatText] = useState("");
  const [sendingChat, setSendingChat] = useState(false);

  // Student Feedback on Training
  const [feedbackText, setFeedbackText] = useState(
    enrollment.instructorRemark || ""
  );
  const [feedbackSaved, setFeedbackSaved] = useState("");

  const [statusMsg, setStatusMsg] = useState("");

  async function loadClassroom() {
    if (!enrollment?.courseId) return;
    try {
      const params = new URLSearchParams({
        courseId: String(enrollment.courseId),
        batchId: String(enrollment.batchId || ""),
        enrollmentId: String(enrollment.enrollmentId || ""),
      });
      const res = await fetch(`/api/courses/classroom?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const d = await res.json();
        if (Array.isArray(d.materials)) setMaterials(d.materials);
        if (Array.isArray(d.messages)) setMessages(d.messages);
        if (Array.isArray(d.submissions)) setSubmissions(d.submissions);
      }
    } catch {}
  }

  useEffect(() => {
    loadClassroom();
  }, [enrollment?.courseId, enrollment?.enrollmentId]);

  const lessons = materials.filter((m) => m.kind === "lesson");
  const tasks = materials.filter(
    (m) => m.kind === "quiz" || m.kind === "assignment"
  );

  async function handleSubmitTask(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTask || !access.isOpen) return;
    setSubmittingTask(true);
    setStatusMsg("");
    try {
      const res = await fetch("/api/courses/classroom", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit_work",
          enrollmentId: enrollment.enrollmentId,
          materialId: selectedTask.id,
          materialTitle: selectedTask.title,
          questions: selectedTask.questions || [],
          answers,
          workText,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setStatusMsg(
          `✅ ተልኳል! የተገኘ ውጤት: ${data.earned}/${data.maxScore} (${data.percentage100}/100) · አጠቃላይ ውጤት: ${data.overallScore}/100`
        );
        setSelectedTask(null);
        setAnswers({});
        setWorkText("");
        await loadClassroom();
      } else {
        setStatusMsg(`❌ ${data.error || "ማስገባት አልተሳካም"}`);
      }
    } finally {
      setSubmittingTask(false);
    }
  }

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!chatText.trim() || !access.isOpen) return;
    setSendingChat(true);
    try {
      const res = await fetch("/api/courses/classroom", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_message",
          courseId: enrollment.courseId,
          batchId: enrollment.batchId || "",
          enrollmentId: enrollment.enrollmentId,
          senderRole: "student",
          senderName: enrollment.studentName,
          text: chatText.trim(),
        }),
      });
      if (res.ok) {
        setChatText("");
        await loadClassroom();
      }
    } finally {
      setSendingChat(false);
    }
  }

  async function handleSendFeedback(e: React.FormEvent) {
    e.preventDefault();
    setFeedbackSaved("");
    const res = await fetch("/api/admin/enrollments", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...enrollment,
        instructorRemark: feedbackText,
      }),
    });
    if (res.ok) {
      setFeedbackSaved("✅ አስተያየትዎ ተመዝግቧል። እናመሰግናለን!");
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5 shadow-sm">
      {/* Classroom Status Banner */}
      <div
        className={`rounded-xl p-4 border text-xs font-semibold flex flex-wrap items-center justify-between gap-3 ${
          access.isOpen
            ? "bg-emerald-50 border-emerald-300 text-emerald-950"
            : "bg-slate-900 border-slate-700 text-white"
        }`}
      >
        <div>
          <p>{access.labelAm}</p>
          <p className="opacity-75 mt-0.5">
            {enrollment.batchId ? `ባች: ${enrollment.batchId} · ` : ""}
            ጀማሪ ቀን: {enrollment.startDate || "ገና አልተወሰነም"} · ማጠናቀቂያ:{" "}
            {enrollment.endDate || "—"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {enrollment.score && (
            <span className="px-3 py-1 rounded-full bg-orange-500 text-white font-extrabold">
              ውጤት: {enrollment.score}/100 ({enrollment.grade || ""})
            </span>
          )}
          {enrollment.certificateStatus === "issued" && (
            <Link
              href={`/courses/certificate/${enrollment.enrollmentId}`}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold"
            >
              🏆 ሰርትፊኬት ይውሰዱ
            </Link>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-xl bg-orange-50 border border-orange-300 text-orange-950 text-xs font-semibold">
          {statusMsg}
        </div>
      )}

      {/* Workspace Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-3 text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab("lessons")}
          className={`px-3.5 py-2 rounded-xl ${
            activeTab === "lessons"
              ? "bg-slate-900 text-white"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          📖 ትምህርት & ቪዲዮ ({lessons.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("tasks")}
          className={`px-3.5 py-2 rounded-xl ${
            activeTab === "tasks"
              ? "bg-slate-900 text-white"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          ✍️ ጥያቄ & ፈተና ({tasks.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("chat")}
          className={`px-3.5 py-2 rounded-xl ${
            activeTab === "chat"
              ? "bg-slate-900 text-white"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          💬 ኮምኒኬሽን ({messages.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("payment")}
          className={`px-3.5 py-2 rounded-xl ${
            activeTab === "payment"
              ? "bg-slate-900 text-white"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          💳 ክፍያ & ስታተስ
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("profile")}
          className={`px-3.5 py-2 rounded-xl ${
            activeTab === "profile"
              ? "bg-slate-900 text-white"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          👤 ሙሉ ዲቴል መረጃ
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("feedback")}
          className={`px-3.5 py-2 rounded-xl ${
            activeTab === "feedback"
              ? "bg-slate-900 text-white"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          ⭐ አስተያየት ስጥ
        </button>
      </div>

      {/* Lessons Tab */}
      {activeTab === "lessons" &&
        (!access.isOpen ? (
          <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2 text-xs">
            <p className="text-3xl">🔒</p>
            <p className="font-bold text-slate-900 text-sm">{access.labelAm}</p>
            {access.reason === "completed" && (
              <Link
                href="/courses"
                className="inline-block mt-2 px-4 py-2 rounded-xl bg-orange-500 text-white font-bold"
              >
                ➕ ሌላ ኮርስ ይመዝገቡ
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {lessons.length === 0 ? (
              <p className="text-xs text-slate-500">
                አሰልጣኙ ገና የትምህርት ጽሁፍ/ምስል/ሊንክ አልለጠፈም።
              </p>
            ) : (
              lessons.map((item) => {
                const ytId = extractYouTubeId(item.youtubeUrl);
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3"
                  >
                    <h4 className="font-bold text-slate-900 text-sm">
                      📌 {item.title}
                    </h4>
                    {item.bodyText && (
                      <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                        {item.bodyText}
                      </p>
                    )}
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="rounded-xl max-h-72 object-cover border"
                      />
                    )}
                    {ytId && (
                      <div className="aspect-video max-w-xl rounded-xl overflow-hidden bg-slate-900">
                        <iframe
                          src={`https://www.youtube.com/embed/${ytId}?rel=0`}
                          className="w-full h-full"
                          allowFullScreen
                        />
                      </div>
                    )}
                    {item.resourceLink && (
                      <a
                        href={item.resourceLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block text-xs font-bold text-orange-600 underline"
                      >
                        📎 የስልጠና ፋይል / ሊንክ ይክፈቱ →
                      </a>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ))}

      {/* Tasks / Quizzes Tab */}
      {activeTab === "tasks" &&
        (!access.isOpen ? (
          <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs font-bold text-slate-800">
            🔒 {access.labelAm}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              {tasks.map((task) => {
                const done = submissions.find((s) => s.materialId === task.id);
                return (
                  <div
                    key={task.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 text-sm">
                        {task.kind === "quiz" ? "📝 ፈተና" : "📋 ጥያቄ / ስራ"}:{" "}
                        {task.title}
                      </span>
                      {done && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                          {done.percentage100}/100
                        </span>
                      )}
                    </div>
                    <p className="text-slate-600">{task.bodyText}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTask(task);
                        setAnswers({});
                        setWorkText("");
                      }}
                      className="px-3.5 py-2 rounded-xl bg-orange-500 text-white font-bold"
                    >
                      {done ? "✍️ እንደገና ስራ" : "✍️ ጥያቄውን ስራ / መልስ"}
                    </button>
                  </div>
                );
              })}
            </div>

            {selectedTask && (
              <form
                onSubmit={handleSubmitTask}
                className="p-5 rounded-2xl border-2 border-orange-400 bg-white space-y-3 text-xs"
              >
                <div className="flex justify-between items-center">
                  <h4 className="font-bold text-slate-900 text-sm">
                    ✍️ {selectedTask.title}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setSelectedTask(null)}
                    className="text-slate-500"
                  >
                    ✕
                  </button>
                </div>

                {(selectedTask.questions || []).map(
                  (q: any, idx: number) => (
                    <div key={q.id || idx} className="space-y-1">
                      <label className="font-semibold text-slate-800 block">
                        {idx + 1}. {q.prompt} ({q.maxPoints || 10} ነጥብ)
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={answers[q.id] || ""}
                        onChange={(e) =>
                          setAnswers({ ...answers, [q.id]: e.target.value })
                        }
                        className="w-full border rounded-xl p-2.5"
                      />
                    </div>
                  )
                )}

                {(!selectedTask.questions ||
                  selectedTask.questions.length === 0) && (
                  <textarea
                    rows={4}
                    required
                    placeholder="መልስዎን ወይም የሰሩትን ሊንክ እዚህ ያስገቡ..."
                    value={workText}
                    onChange={(e) => setWorkText(e.target.value)}
                    className="w-full border rounded-xl p-2.5"
                  />
                )}

                <button
                  type="submit"
                  disabled={submittingTask}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold"
                >
                  {submittingTask ? "በማስላት ላይ..." : "✅ መልስ አስገባ & ውጤት ስላ"}
                </button>
              </form>
            )}
          </div>
        ))}

      {/* Chat Tab */}
      {activeTab === "chat" &&
        (!access.isOpen ? (
          <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs font-bold text-slate-800">
            🔒 {access.labelAm}
          </div>
        ) : (
          <div className="space-y-3 text-xs">
            <div className="max-h-64 overflow-y-auto space-y-2 p-3 rounded-xl bg-slate-50 border">
              {messages.length === 0 ? (
                <p className="text-slate-400">ገና መልዕክት የለም።</p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-2.5 rounded-xl max-w-md ${
                      m.senderRole === "student"
                        ? "bg-orange-100 text-slate-900 ml-auto"
                        : "bg-white border text-slate-800"
                    }`}
                  >
                    <p className="font-bold text-[11px] text-slate-600">
                      {m.senderName} ({m.senderRole})
                    </p>
                    <p className="mt-0.5">{m.text}</p>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleSendChat} className="flex gap-2">
              <input
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="ለአሰልጣኙ መልዕክት ይጻፉ..."
                className="flex-1 border rounded-xl px-3 py-2"
              />
              <button
                type="submit"
                disabled={sendingChat}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold"
              >
                ላክ
              </button>
            </form>
          </div>
        ))}

      {/* Payment & Status Tab */}
      {activeTab === "payment" && (
        <div className="grid sm:grid-cols-3 gap-3 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 border">
            <p className="text-slate-500">የምዝገባ ስታተስ</p>
            <p className="text-base font-extrabold text-slate-900 mt-1">
              {enrollment.enrollmentStatus}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
            <p className="text-emerald-800">የተከፈለ ክፍያ</p>
            <p className="text-base font-extrabold text-emerald-700 mt-1">
              {Number(enrollment.paidAmount || 0).toLocaleString()} /{" "}
              {Number(enrollment.totalFee || 0).toLocaleString()} ETB
            </p>
          </div>
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
            <p className="text-rose-800">ቀሪ ክፍያ</p>
            <p className="text-base font-extrabold text-rose-700 mt-1">
              {Number(enrollment.remainingBalance || 0).toLocaleString()} ETB
            </p>
          </div>
        </div>
      )}

      {/* Full Student Detail Tab */}
      {activeTab === "profile" && (
        <div className="p-4 rounded-xl bg-slate-50 border text-xs space-y-1.5">
          <p>
            <strong>ሰልጣኝ:</strong> {enrollment.studentName} (
            {enrollment.studentNameAm || "—"})
          </p>
          <p>
            <strong>ኮርስ:</strong> {course?.title?.am || enrollment.courseTitle}
          </p>
          <p>
            <strong>የተመዘገበበት ቀን:</strong>{" "}
            {enrollment.enrolledDate ||
              String(enrollment.enrolledAt || "").slice(0, 10) ||
              "—"}
          </p>
          <p>
            <strong>የሚጀምርበት ቀን:</strong> {enrollment.startDate || "—"}
          </p>
          <p>
            <strong>የሚጨርስበት ቀን:</strong> {enrollment.endDate || "—"}
          </p>
          <p>
            <strong>ስልክ / ኢሜይል:</strong> {enrollment.phone} ·{" "}
            {enrollment.email}
          </p>
        </div>
      )}

      {/* Feedback Tab */}
      {activeTab === "feedback" && (
        <form onSubmit={handleSendFeedback} className="space-y-3 text-xs">
          <label className="font-bold text-slate-900 block">
            ⭐ ስለ ስልጠናው እና አሰጣጡ አስተያየትዎን ይስጡ
          </label>
          <textarea
            rows={3}
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            placeholder="አስተያየትዎን እዚህ ይጻፉ..."
            className="w-full border rounded-xl p-3"
          />
          {feedbackSaved && (
            <p className="text-emerald-700 font-bold">{feedbackSaved}</p>
          )}
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-orange-500 text-white font-bold"
          >
            አስተያየት ላክ
          </button>
        </form>
      )}
    </div>
  );
}
