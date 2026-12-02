// src/lib/training-engine.ts
export interface AssessmentItem {
  id: string;
  title: string;
  earned: number;
  maxScore: number;
  createdByRole?: string;
  createdAt?: string;
}

export function calculateScoreOutOf100(items: AssessmentItem[]): {
  score: number;
  grade: string;
  totalEarned: number;
  totalMax: number;
} {
  if (!Array.isArray(items) || items.length === 0) {
    return { score: 0, grade: "", totalEarned: 0, totalMax: 0 };
  }

  let totalEarned = 0;
  let totalMax = 0;
  for (const item of items) {
    const e = Number(item.earned);
    const m = Number(item.maxScore);
    if (!isNaN(e) && !isNaN(m) && m > 0) {
      totalEarned += e;
      totalMax += m;
    }
  }

  if (totalMax <= 0) {
    return { score: 0, grade: "", totalEarned: 0, totalMax: 0 };
  }

  const rawPercent = (totalEarned / totalMax) * 100;
  const score = Math.round(Math.min(100, Math.max(0, rawPercent)) * 100) / 100;

  let grade = "F";
  if (score >= 90) grade = "A+";
  else if (score >= 85) grade = "A";
  else if (score >= 80) grade = "A-";
  else if (score >= 75) grade = "B+";
  else if (score >= 70) grade = "B";
  else if (score >= 60) grade = "C";
  else if (score >= 50) grade = "D";

  return { score, grade, totalEarned, totalMax };
}

export function computeEndDateFromDuration(
  startDateIso: string,
  durationText: string
): string {
  const start = new Date(startDateIso || Date.now());
  if (isNaN(start.getTime())) return "";

  const lower = String(durationText || "").toLowerCase();
  const numMatch = lower.match(/(\d+)/);
  const count = numMatch ? Number(numMatch[1]) : 6;

  let days = count * 7;
  if (lower.includes("month") || lower.includes("ወር")) {
    days = count * 30;
  } else if (lower.includes("day") || lower.includes("ቀን")) {
    days = count;
  }

  const end = new Date(start.getTime() + days * 24 * 60 * 60 * 1000);
  return end.toISOString().slice(0, 10);
}
