// src/lib/instructor-auth.ts
import crypto from "crypto";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import {
  ensureInstructorsSheet,
  INSTRUCTORS_SHEET,
} from "@/lib/web-courses";
import { invalidateSheetCache } from "@/lib/google-sheets";

export const INSTRUCTOR_COOKIE_NAME = "click_instructor_session";

function getSecret(): string {
  return (
    process.env.INSTRUCTOR_AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    "click-instructor-secret-key-2026"
  );
}

export interface InstructorSessionPayload {
  instructorId: string;
  fullName: string;
  email: string;
  revenueShareMode: "internal" | "independent_50_50";
  canGrade: boolean;
  exp: number;
}

export function signInstructorSession(
  payload: Omit<InstructorSessionPayload, "exp">
): string {
  const full: InstructorSessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(full)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyInstructorSession(
  token: string | undefined | null
): InstructorSessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");

  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as InstructorSessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (!parsed.instructorId || !parsed.email) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getServerInstructorSession(): Promise<InstructorSessionPayload | null> {
  try {
    const store = await cookies();
    const raw = store.get(INSTRUCTOR_COOKIE_NAME)?.value;
    return verifyInstructorSession(raw);
  } catch {
    return null;
  }
}

export async function registerInstructorSelf(data: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  specialization?: string;
  photoUrl?: string;
  revenueShareMode?: "internal" | "independent_50_50";
}): Promise<{ ok: boolean; instructorId?: string; error?: string }> {
  try {
    const fullName = String(data.fullName || "").trim();
    const email = String(data.email || "").trim().toLowerCase();
    const phone = String(data.phone || "").trim();
    const password = String(data.password || "");

    if (!fullName || !email || !phone || password.length < 6) {
      return {
        ok: false,
        error: "ሙሉ ስም፣ ኢሜይል፣ ስልክ እና ቢያንስ 6 ፊደል ያለው የይለፍ ቃል ያስፈልጋል።",
      };
    }

    const sheet = await ensureInstructorsSheet();
    const rows = await sheet.getRows();

    const exists = rows.some(
      (r) => String(r.get("Email") || "").toLowerCase().trim() === email
    );
    if (exists) {
      return { ok: false, error: "ይህ ኢሜይል አስቀድሞ ተመዝግቧል።" };
    }

    const maxNum = rows.reduce((max, r) => {
      const id = String(r.get("Instructor_ID") || "");
      const n = Number(id.replace("INST-", ""));
      return isNaN(n) ? max : Math.max(max, n);
    }, 0);
    const instructorId = `INST-${String(maxNum + 1).padStart(3, "0")}`;
    const hash = await bcrypt.hash(password, 10);
    const now = new Date().toISOString();

    await sheet.addRow({
      Instructor_ID: instructorId,
      Full_Name: fullName,
      Email: email,
      Phone: phone,
      Password_Hash: hash,
      Specialization: String(data.specialization || "").trim(),
      Assigned_Course_IDs: "",
      Can_Grade: "TRUE",
      Status: "pending_approval",
      Revenue_Share_Mode:
        data.revenueShareMode === "independent_50_50"
          ? "independent_50_50"
          : "internal",
      Photo_URL: String(data.photoUrl || "").trim(),
      Balance_Earned: 0,
      Balance_Withdrawn: 0,
      Pending_Withdrawal_Amount: 0,
      Withdrawal_Status: "none",
      Created_At: now,
      Updated_At: now,
    });

    invalidateSheetCache(INSTRUCTORS_SHEET);
    return { ok: true, instructorId };
  } catch (e: any) {
    return { ok: false, error: e.message || "ምዝገባ አልተሳካም።" };
  }
}

export async function authenticateInstructor(
  emailInput: string,
  passwordInput: string
): Promise<{
  ok: boolean;
  session?: Omit<InstructorSessionPayload, "exp">;
  error?: string;
}> {
  try {
    const email = String(emailInput || "").trim().toLowerCase();
    const password = String(passwordInput || "");
    if (!email || !password) {
      return { ok: false, error: "ኢሜይል እና የይለፍ ቃል ያስገቡ።" };
    }

    const sheet = await ensureInstructorsSheet();
    const rows = await sheet.getRows();
    const row = rows.find(
      (r) => String(r.get("Email") || "").toLowerCase().trim() === email
    );
    if (!row) {
      return { ok: false, error: "የተሳሳተ ኢሜይል ወይም የይለፍ ቃል።" };
    }

    const status = String(row.get("Status") || "pending_approval")
      .toLowerCase()
      .trim();
    if (status === "blocked") {
      return {
        ok: false,
        error: "አካውንትዎ በአድሚን ተታግዷል። እባክዎ አድሚኑን ያነጋግሩ።",
      };
    }
    if (status !== "active") {
      return {
        ok: false,
        error:
          "ምዝገባዎ በአድሚን እየተጠበቀ ነው (Pending Approval)። ከጸደቀ በኋላ መግባት ይችላሉ።",
      };
    }

    const hash = String(row.get("Password_Hash") || "");
    const valid = hash.startsWith("$2")
      ? await bcrypt.compare(password, hash)
      : password === hash;
    if (!valid) {
      return { ok: false, error: "የተሳሳተ ኢሜይል ወይም የይለፍ ቃል።" };
    }

    return {
      ok: true,
      session: {
        instructorId: String(row.get("Instructor_ID") || ""),
        fullName: String(row.get("Full_Name") || ""),
        email: String(row.get("Email") || ""),
        revenueShareMode:
          String(row.get("Revenue_Share_Mode") || "") === "independent_50_50"
            ? "independent_50_50"
            : "internal",
        canGrade: String(row.get("Can_Grade") || "TRUE").toUpperCase() === "TRUE",
      },
    };
  } catch (e: any) {
    return { ok: false, error: e.message || "መግባት አልተሳካም።" };
  }
}
