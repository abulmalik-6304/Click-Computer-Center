// src/lib/classroom-helpers.ts
import { calculateScoreOutOf100, type AssessmentItem } from "@/lib/training-engine";

export function getClassroomAccessState(enrollment: any, todayStr?: string) {
  const today = (todayStr || new Date().toISOString().slice(0, 10)).slice(0, 10);
  const status = String(enrollment?.enrollmentStatus || "pending").toLowerCase();
  const certStatus = String(enrollment?.certificateStatus || "pending").toLowerCase();
  const startDate = String(enrollment?.startDate || "").slice(0, 10);
  const endDate = String(enrollment?.endDate || "").slice(0, 10);

  if (status === "blocked") {
    return {
      isOpen: false,
      reason: "blocked" as const,
      labelAm: "🚫 አካውንትዎ/ምዝገባዎ ታግዷል፤ የመማሪያ ክፍል ዝግ ነው።",
      labelEn: "🚫 Your enrollment is blocked. Classroom access is closed.",
    };
  }

  if (status !== "approved" && status !== "completed") {
    return {
      isOpen: false,
      reason: "unapproved" as const,
      labelAm: "⏳ ክፍያዎና ምዝገባዎ እስኪጸድቅ የመማሪያ ክፍል ዝግ ነው።",
      labelEn: "⏳ Classroom unlocks after payment & enrollment approval.",
    };
  }

  if (status === "completed" || certStatus === "issued") {
    return {
      isOpen: false,
      reason: "completed" as const,
      labelAm:
        "🏁 ስልጠናውን አጠናቀዋል / ሰርትፊኬት ወጥቷል — የመማሪያ ክፍሉ ተዘግቷል። (ለሌላ ኮርስ በድጋሚ መመዝገብ ይችላሉ)",
      labelEn:
        "🏁 Course completed / Certificate issued — Classroom is closed. You can enroll in another course.",
    };
  }

  if (startDate && today < startDate) {
    return {
      isOpen: false,
      reason: "not_started" as const,
      labelAm: `📅 ስልጠናው የሚጀምረው በ ${startDate} ነው። ከዚህ ቀን ጀምሮ ክፍሉ ይከፈታል።`,
      labelEn: `📅 Training starts on ${startDate}. Classroom opens on that date.`,
    };
  }

  if (endDate && today > endDate) {
    return {
      isOpen: false,
      reason: "expired" as const,
      labelAm: `🔒 የስልጠና ጊዜ (${endDate}) ተጠናቋል — የመማሪያ ክፍሉ ተዘግቷል።`,
      labelEn: `🔒 Training period ended on ${endDate}. Classroom is closed.`,
    };
  }

  return {
    isOpen: true,
    reason: "active" as const,
    labelAm: "✅ የስልጠና ክፍል ክፍት ነው (ትምህርት፣ ጥያቄ/ፈተና እና ኮምኒኬሽን)",
    labelEn: "✅ Classroom is active (Lessons, Quizzes/Assignments & Chat)",
  };
}

export function extractYouTubeId(urlOrId: string): string {
  const raw = String(urlOrId || "").trim();
  if (!raw) return "";
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
  const m = raw.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return m ? m[1] : "";
}

export function mergeAssessmentScore(
  existingJson: string,
  title: string,
  earned: number,
  maxScore: number
) {
  let items: AssessmentItem[] = [];
  try {
    const parsed = JSON.parse(existingJson || "[]");
    if (Array.isArray(parsed)) items = parsed;
  } catch {}

  const idx = items.findIndex(
    (it) => it.title.toLowerCase() === title.trim().toLowerCase()
  );
  const nextItem: AssessmentItem = {
    id: idx >= 0 ? items[idx].id : `sub-${Date.now()}`,
    title: title.trim(),
    earned: Number(earned) || 0,
    maxScore: Math.max(1, Number(maxScore) || 100),
  };

  if (idx >= 0) items[idx] = nextItem;
  else items.push(nextItem);

  const calc = calculateScoreOutOf100(items);
  return {
    assessmentsJson: JSON.stringify(items),
    score: String(calc.score),
    grade: calc.grade,
  };
}
