// src/components/courses/InstructorTeachingWorkspace.tsx
"use client";

import { useEffect, useState } from "react";

export default function InstructorTeachingWorkspace({
  instructorId,
  instructorName,
  courses,
  students,
}: {
  instructorId: string;
  instructorName: string;
  courses: any[];
  students: any[];
}) {
  const [selectedCourseId, setSelectedCourseId] = useState(courses[0]?.id || "");
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [materials, setMaterials] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [msgStatus, setMsgStatus] = useState("");

  const [kind, setKind] = useState<"lesson" | "quiz" | "assignment">("lesson");
  const [title, setTitle] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [resourceLink, setResourceLink] = useState("");
  const [questionPrompt, setQuestionPrompt] = useState("");
  const [questionPoints, setQuestionPoints] = useState(20);
  const [questions, setQuestions] = useState<
    Array<{ id: string; prompt: string; maxPoints: number }>
  >([]);

  const [chatInput, setChatInput] = useState("");

  const courseStudents = students.filter(
    (s) =>
      (!selectedCourseId || s.courseId === selectedCourseId) &&
      (!selectedBatchId || s.batchId === selectedBatchId)
  );

  const availableBatches = Array.from(
    new Set(
      students
        .filter((s) => !selectedCourseId || s.courseId === selectedCourseId)
        .map((s) => String(s.batchId || "").trim())
        .filter(Boolean)
    )
  );

  async function refreshWorkspace() {
    if (!selectedCourseId) return;
    const params = new URLSearchParams({
      courseId: selectedCourseId,
      batchId: selectedBatchId,
    });
    const res = await fetch(`/api/courses/classroom?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const d = await res.json();
      if (Array.isArray(d.materials)) setMaterials(d.materials);
      if (Array.isArray(d.messages)) setMessages(d.messages);
    }
  }

  useEffect(() => {
    refreshWorkspace();
  }, [selectedCourseId, selectedBatchId]);

  function addQuestion() {
    if (!questionPrompt.trim()) return;
    setQuestions((prev) => [
      ...prev,
      {
        id: `q-${Date.now()}-${prev.length}`,
        prompt: questionPrompt.trim(),
        maxPoints: Math.max(1, Number(questionPoints) || 10),
      },
    ]);
    setQuestionPrompt("");
  }

  async function handlePublishMaterial(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourseId || !title.trim()) return;
    setMsgStatus("");
    const res = await fetch("/api/courses/classroom", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "post_material",
        courseId: selectedCourseId,
        batchId: selectedBatchId,
        instructorId,
        kind,
        title: title.trim(),
        bodyText,
        imageUrl,
        youtubeUrl,
        resourceLink,
        questions,
      }),
    });
    if (res.ok) {
      setMsgStatus("✅ የስልጠና ቁሳቁስ / ጥያቄ ተለጥፏል!");
      setTitle("");
      setBodyText("");
      setImageUrl("");
      setYoutubeUrl("");
      setResourceLink("");
      setQuestions([]);
      await refreshWorkspace();
    }
  }

  async function handleSendInstructorMsg(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim() || !selectedCourseId) return;
    const res = await fetch("/api/courses/classroom", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "send_message",
        courseId: selectedCourseId,
        batchId: selectedBatchId,
        senderRole: "instructor",
        senderName: instructorName,
        text: chatInput.trim(),
      }),
    });
    if (res.ok) {
      setChatInput("");
      await refreshWorkspace();
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div>
          <h3 className="font-bold text-slate-900 text-base">
            🎓 የአሰልጣኝ የመማሪያ ክፍል፣ ጥያቄ/ፈተና እና ኮምኒኬሽን
          </h3>
          <p className="text-xs text-slate-500">
            የተመደቡልዎትን ሰልጣኞች ሊስት ይመልከቱ፣ ጽሁፍ/ምስል/ዩቲዩብ/ፋይል ሊንክ እና ጥያቄ ይለጥፉ
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <select
            value={selectedCourseId}
            onChange={(e) => {
              setSelectedCourseId(e.target.value);
              setSelectedBatchId("");
            }}
            className="border rounded-xl px-3 py-2 font-semibold"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.titleAm || c.titleEn}
              </option>
            ))}
          </select>

          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="border rounded-xl px-3 py-2 font-semibold"
          >
            <option value="">ሁሉም ባች</option>
            {availableBatches.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
      </div>

      {msgStatus && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold">
          {msgStatus}
        </div>
      )}

      {/* Assigned Students Roster */}
      <div className="space-y-2">
        <h4 className="font-bold text-slate-900 text-xs">
          👨‍🎓 የሰልጣኝ ሊስት ({courseStudents.length})
        </h4>
        <div className="overflow-x-auto border rounded-xl">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b text-slate-600">
              <tr>
                <th className="p-2.5">ስም</th>
                <th className="p-2.5">ባች</th>
                <th className="p-2.5">ቀናት</th>
                <th className="p-2.5">ውጤት (/100)</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {courseStudents.map((s) => (
                <tr key={s.enrollmentId}>
                  <td className="p-2.5 font-bold text-slate-900">
                    {s.studentName}
                  </td>
                  <td className="p-2.5">{s.batchId || "—"}</td>
                  <td className="p-2.5">
                    {s.startDate || "—"} → {s.endDate || "—"}
                  </td>
                  <td className="p-2.5 font-bold text-emerald-700">
                    {s.score ? `${s.score}/100` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Post Lesson / Quiz / Assignment */}
      <form
        onSubmit={handlePublishMaterial}
        className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-bold text-slate-900 text-sm">
            ➕ ትምህርት / ፈተና / ጥያቄ መለጠፊያ
          </h4>
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as any)}
            className="border rounded-lg px-3 py-1.5 bg-white font-bold"
          >
            <option value="lesson">📖 የስልጠና ጽሁፍ / ምስል / ቪዲዮ / ፋይል</option>
            <option value="quiz">📝 ፈተና (Quiz - በራሱ ውጤት የሚያስላ)</option>
            <option value="assignment">📋 ጥያቄ / ስራ (Student Task)</option>
          </select>
        </div>

        <input
          required
          placeholder="ርዕስ (Title) *"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full border rounded-xl bg-white px-3 py-2"
        />

        <textarea
          rows={3}
          placeholder="የስልጠና ጽሁፍ ወይም የፈተና/ጥያቄ መመሪያ..."
          value={bodyText}
          onChange={(e) => setBodyText(e.target.value)}
          className="w-full border rounded-xl bg-white px-3 py-2"
        />

        <div className="grid sm:grid-cols-3 gap-2">
          <input
            placeholder="የስልጠና ምስል URL (Image)"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="border rounded-xl bg-white px-3 py-2"
          />
          <input
            placeholder="የዩቲዩብ ሊንክ (YouTube URL)"
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            className="border rounded-xl bg-white px-3 py-2"
          />
          <input
            placeholder="የስልጠና ፋይል / ሊንክ (File / Link)"
            value={resourceLink}
            onChange={(e) => setResourceLink(e.target.value)}
            className="border rounded-xl bg-white px-3 py-2"
          />
        </div>

        {/* Questions Builder for Quiz/Assignment */}
        <div className="p-3 rounded-xl bg-white border space-y-2">
          <p className="font-bold text-slate-800">
            ❓ ጥያቄዎች ያክሉ (ተማሪው ሲሰራ ውጤቱን በራሱ ያስላል)
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              placeholder="የጥያቄው ጽሁፍ..."
              value={questionPrompt}
              onChange={(e) => setQuestionPrompt(e.target.value)}
              className="flex-1 min-w-[200px] border rounded-lg px-3 py-1.5"
            />
            <input
              type="number"
              min={1}
              value={questionPoints}
              onChange={(e) => setQuestionPoints(Number(e.target.value))}
              className="w-24 border rounded-lg px-2 py-1.5"
            />
            <button
              type="button"
              onClick={addQuestion}
              className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold"
            >
              + ጥያቄ ጨምር
            </button>
          </div>
          {questions.length > 0 && (
            <ul className="space-y-1 text-[11px] text-slate-700">
              {questions.map((q, i) => (
                <li key={q.id}>
                  {i + 1}. {q.prompt} ({q.maxPoints} pts)
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold"
        >
          🚀 ለሰልጣኞች አጋራ / ልቀቅ
        </button>
      </form>

      {/* Instructor-Student Communication */}
      <div className="p-4 rounded-2xl border border-slate-200 space-y-3 text-xs">
        <h4 className="font-bold text-slate-900">
          💬 ከሰልጣኞች ጋር ኮምኒኬሽን ({messages.length})
        </h4>
        <div className="max-h-48 overflow-y-auto space-y-1.5 bg-slate-50 p-3 rounded-xl">
          {messages.map((m) => (
            <div key={m.id} className="bg-white p-2 rounded-lg border">
              <span className="font-bold text-slate-900">{m.senderName}: </span>
              <span>{m.text}</span>
            </div>
          ))}
        </div>
        <form onSubmit={handleSendInstructorMsg} className="flex gap-2">
          <input
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="ለሰልጣኞቹ መልዕክት ይጻፉ..."
            className="flex-1 border rounded-xl px-3 py-2"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold"
          >
            ላክ
          </button>
        </form>
      </div>
    </div>
  );
}
