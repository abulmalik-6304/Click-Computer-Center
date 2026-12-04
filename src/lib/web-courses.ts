// src/lib/web-courses.ts
import { getSheet, getDoc, invalidateSheetCache } from "@/lib/google-sheets";

export const WEB_COURSES_SHEET = "Web_Courses_TBL";
export const ENROLLMENTS_SHEET = "Course_Enrollments_TBL";
export const INSTRUCTORS_SHEET = "Course_Instructors_TBL";
export const NOTIFICATIONS_SHEET = "Course_Notifications_TBL";
export const WITHDRAWALS_SHEET = "Course_Withdrawals_TBL";

export interface CourseLesson {
  id: string;
  titleAm: string;
  titleEn: string;
  youtubeUrl: string;
  videoId: string;
  duration?: string;
  isFreePreview?: boolean;
}

export interface WebCourse {
  id: string;
  title: { am: string; en: string };
  description: { am: string; en: string };
  icon: string;
  duration: { am: string; en: string };
  level: { am: string; en: string };
  fee: number;
  youtubePlaylistId: string;
  lessons: CourseLesson[];
  gradient: string;
  highlights: { am: string; en: string }[];
  status: "active" | "archived";
  /** ✅ አዲስ: የድርጅቱ የውስጥ ኮርስ መሆኑን የሚያሳይ */
  isInternal?: boolean;
}

export function extractYouTubeVideoId(urlOrId: string): string {
  const raw = String(urlOrId || "").trim();
  if (!raw) return "";
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
  try {
    const u = new URL(raw);
    if (u.hostname.includes("youtu.be")) {
      return u.pathname.replace("/", "").slice(0, 11);
    }
    const v = u.searchParams.get("v");
    if (v) return v.slice(0, 11);
    const embedMatch = u.pathname.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
    if (embedMatch) return embedMatch[1];
  } catch {}
  return "";
}

// ✅ ሁሉም የውስጥ (In-house) ኮርሶች ብቻ
export const DEFAULT_COURSES: WebCourse[] = [
  {
    id: "basic-computer",
    title: { am: "መሰረታዊ የኮምፒውተር ትምህርት", en: "Basic Computer Skills" },
    description: {
      am: "የኮምፒውተር መሰረታዊ ክህሎቶች — Windows, MS Office (Word, Excel, PowerPoint), ኢንተርኔት እና ኢሜል።",
      en: "Computer fundamentals — Windows, MS Office (Word, Excel, PowerPoint), internet & email.",
    },
    icon: "💻",
    duration: { am: "6 ሳምንት", en: "6 weeks" },
    level: { am: "መጀመሪያ", en: "Beginner" },
    fee: 3500,
    youtubePlaylistId: "",
    lessons: [],
    gradient: "from-blue-500 to-cyan-500",
    highlights: [
      { am: "MS Office 365", en: "MS Office 365" },
      { am: "ኢንተርኔት ክህሎት", en: "Internet skills" },
      { am: "ሰርተፊኬት", en: "Certificate" },
    ],
    status: "active",
    isInternal: true,
  },
  {
    id: "graphics-design",
    title: { am: "ግራፊክስ ዲዛይን", en: "Graphics Design" },
    description: {
      am: "Photoshop, Illustrator, የምርት ስም አሰራር (branding), እና ሶሻል ሚዲያ ዲዛይን።",
      en: "Photoshop, Illustrator, branding, and social media design.",
    },
    icon: "🎨",
    duration: { am: "8 ሳምንት", en: "8 weeks" },
    level: { am: "መጀመሪያ → መካከለኛ", en: "Beginner → Intermediate" },
    fee: 6000,
    youtubePlaylistId: "",
    lessons: [],
    gradient: "from-purple-500 to-pink-500",
    highlights: [
      { am: "Adobe CC", en: "Adobe CC" },
      { am: "ፖርትፎሊዮ", en: "Portfolio" },
      { am: "ፍሪላንስ", en: "Freelance ready" },
    ],
    status: "active",
    isInternal: true,
  },
  {
    id: "video-editing",
    title: { am: "ቪዲዮ ኤዲቲንግ", en: "Video Editing" },
    description: {
      am: "Premiere Pro, CapCut, የሙዚቃ አሰራር (audio), እና የቪዲዮ ፕሮዳክሽን ክህሎቶች።",
      en: "Premiere Pro, CapCut, audio editing, and video production skills.",
    },
    icon: "🎬",
    duration: { am: "8 ሳምንት", en: "8 weeks" },
    level: { am: "መጀመሪያ → መካከለኛ", en: "Beginner → Intermediate" },
    fee: 6000,
    youtubePlaylistId: "",
    lessons: [],
    gradient: "from-orange-500 to-red-500",
    highlights: [
      { am: "Premiere Pro", en: "Premiere Pro" },
      { am: "CapCut", en: "CapCut" },
      { am: "YouTube ዝግጁ", en: "YouTube ready" },
    ],
    status: "active",
    isInternal: true,
  },
  {
    id: "digital-marketing",
    title: { am: "ዲጂታል ማርኬቲንግ", en: "Digital Marketing" },
    description: {
      am: "Facebook እና Instagram ማርኬቲንግ, Google Ads, SEO እና የይዘት ማርኬቲንግ።",
      en: "Facebook & Instagram marketing, Google Ads, SEO, and content marketing.",
    },
    icon: "📱",
    duration: { am: "8 ሳምንት", en: "8 weeks" },
    level: { am: "መጀመሪያ → መካከለኛ", en: "Beginner → Intermediate" },
    fee: 5500,
    youtubePlaylistId: "",
    lessons: [],
    gradient: "from-emerald-500 to-teal-500",
    highlights: [
      { am: "Facebook Ads", en: "Facebook Ads" },
      { am: "Google Ads", en: "Google Ads" },
      { am: "SEO", en: "SEO" },
    ],
    status: "active",
    isInternal: true,
  },
];

function parseCourseRow(o: any): WebCourse {
  let hAm: string[] = [];
  let hEn: string[] = [];
  let lessons: CourseLesson[] = [];
  try {
    hAm = JSON.parse(o.Highlights_Am || "[]");
    hEn = JSON.parse(o.Highlights_En || "[]");
  } catch {}
  try {
    const rawLessons = JSON.parse(o.YouTube_Lessons_JSON || "[]");
    if (Array.isArray(rawLessons)) {
      lessons = rawLessons.map((l: any, idx: number) => ({
        id: String(l.id || `lesson-${idx + 1}`),
        titleAm: String(l.titleAm || l.titleEn || `ክፍል ${idx + 1}`),
        titleEn: String(l.titleEn || l.titleAm || `Lesson ${idx + 1}`),
        youtubeUrl: String(l.youtubeUrl || ""),
        videoId:
          String(l.videoId || "") || extractYouTubeVideoId(l.youtubeUrl || ""),
        duration: String(l.duration || ""),
        isFreePreview: Boolean(l.isFreePreview),
      }));
    }
  } catch {}

  return {
    id: String(o.Course_ID || "").trim(),
    title: {
      am: String(o.Title_Am || "").trim(),
      en: String(o.Title_En || "").trim(),
    },
    description: {
      am: String(o.Description_Am || "").trim(),
      en: String(o.Description_En || "").trim(),
    },
    icon: String(o.Icon || "📚").trim(),
    duration: {
      am: String(o.Duration_Am || "").trim(),
      en: String(o.Duration_En || "").trim(),
    },
    level: {
      am: String(o.Level_Am || "").trim(),
      en: String(o.Level_En || "").trim(),
    },
    fee: Number(o.Fee || 0),
    youtubePlaylistId: String(o.YouTube_Playlist_ID || "").trim(),
    lessons,
    gradient: String(o.Gradient || "from-slate-500 to-slate-700").trim(),
    highlights: hAm.map((h, i) => ({ am: h, en: hEn[i] || h })),
    status:
      String(o.Status || "active").toLowerCase() === "archived"
        ? "archived"
        : "active",
    isInternal: true, // ✅ ከSheet የመጡም የውስጥ ናቸው
  };
}

// ✅ አሁን isInternalOnly = true (default) ሁሉንም የውስጥ ኮርሶች ብቻ ይመልሳል
export async function getWebCourses(
  includeArchived = false,
  isInternalOnly = true
): Promise<WebCourse[]> {
  try {
    const sheet = await getSheet(WEB_COURSES_SHEET);
    const rows = await sheet.getRows();
    const sheetCourses = rows
      .map((r) => parseCourseRow(r.toObject()))
      .filter((c) => c.id && (c.title.en || c.title.am));

    const map = new Map<string, WebCourse>();
    for (const def of DEFAULT_COURSES) {
      map.set(def.id, def);
    }
    for (const sc of sheetCourses) {
      map.set(sc.id, sc);
    }

    let merged = Array.from(map.values());
    if (isInternalOnly) {
      merged = merged.filter((c) => c.isInternal === true);
    }
    return includeArchived
      ? merged
      : merged.filter((c) => c.status === "active");
  } catch {
    return DEFAULT_COURSES;
  }
}

export async function getWebCourseById(id: string): Promise<WebCourse | null> {
  const courses = await getWebCourses(true);
  return courses.find((c) => c.id === id) || null;
}

// ✅ Sheet helpers
export async function ensureWebCoursesSheet() {
  try {
    const sheet = await getSheet(WEB_COURSES_SHEET);
    await sheet.loadHeaderRow();
    const headers = sheet.headerValues || [];
    if (!headers.includes("YouTube_Lessons_JSON")) {
      await sheet.setHeaderRow([...headers, "YouTube_Lessons_JSON"]);
      invalidateSheetCache(WEB_COURSES_SHEET);
    }
    return sheet;
  } catch {
    const doc = await getDoc();
    const sheet = await doc.addSheet({
      title: WEB_COURSES_SHEET,
      headerValues: [
        "Course_ID",
        "Title_Am",
        "Title_En",
        "Description_Am",
        "Description_En",
        "Icon",
        "Duration_Am",
        "Duration_En",
        "Level_Am",
        "Level_En",
        "Fee",
        "YouTube_Playlist_ID",
        "YouTube_Lessons_JSON",
        "Gradient",
        "Highlights_Am",
        "Highlights_En",
        "Updated_At",
        "Status",
      ],
    });
    invalidateSheetCache();
    return sheet;
  }
}

export async function ensureEnrollmentsSheet() {
  try {
    return await getSheet(ENROLLMENTS_SHEET);
  } catch {
    const doc = await getDoc();
    const sheet = await doc.addSheet({
      title: ENROLLMENTS_SHEET,
      headerValues: [
        "Enrollment_ID",
        "Customer_ID",
        "Student_Name",
        "Student_Name_Am",
        "Email",
        "Phone",
        "Gender",
        "National_ID_Or_Code",
        "Photo_URL",
        "Course_ID",
        "Course_Title",
        "Batch_ID",
        "Start_Date",
        "End_Date",
        "Study_Mode",
        "Total_Fee",
        "Installment_1",
        "Installment_1_Date",
        "Installment_2",
        "Installment_2_Date",
        "Paid_Amount",
        "Remaining_Balance",
        "Payment_Status",
        "Enrollment_Status",
        "Instructor_ID",
        "Score",
        "Grade",
        "Assessments_JSON",
        "Instructor_Remark",
        "Certificate_ID",
        "Certificate_Status",
        "Certificate_Issued_At",
        "Enrolled_Date",
        "Enrolled_At",
        "Updated_At",
      ],
    });
    invalidateSheetCache();
    return sheet;
  }
}

export async function ensureInstructorsSheet() {
  try {
    return await getSheet(INSTRUCTORS_SHEET);
  } catch {
    const doc = await getDoc();
    const sheet = await doc.addSheet({
      title: INSTRUCTORS_SHEET,
      headerValues: [
        "Instructor_ID",
        "Full_Name",
        "Email",
        "Phone",
        "Password_Hash",
        "Specialization",
        "Assigned_Course_IDs",
        "Assigned_Batch_IDs",
        "Can_Grade",
        "Status",
        "Created_At",
        "Updated_At",
      ],
    });
    invalidateSheetCache();
    return sheet;
  }
}

export async function ensureWithdrawalsSheet() {
  try {
    return await getSheet(WITHDRAWALS_SHEET);
  } catch {
    const doc = await getDoc();
    const sheet = await doc.addSheet({
      title: WITHDRAWALS_SHEET,
      headerValues: [
        "Withdrawal_ID",
        "Instructor_ID",
        "Instructor_Name",
        "Amount",
        "Status",
        "Admin_Note",
        "Requested_At",
        "Processed_At",
        "Receipt_URL",
        "Receipt_Number",
        "Bank_Name",
        "Account_Name",
        "Account_Number",
      ],
    });
    invalidateSheetCache();
    return sheet;
  }
}
