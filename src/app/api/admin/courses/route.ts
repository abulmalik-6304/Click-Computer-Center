// src/app/api/admin/courses/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { invalidateSheetCache } from "@/lib/google-sheets";
import { normalizeRole } from "@/lib/roles";
import {
  ensureWebCoursesSheet,
  extractYouTubeVideoId,
  getWebCourses,
  WEB_COURSES_SHEET,
} from "@/lib/web-courses";

export const revalidate = 0;
export const dynamic = "force-dynamic";

function isAdmin(session: any) {
  const role = normalizeRole(session?.user?.role);
  return role === "owner" || role === "manager";
}

function normalizeLessons(rawLessons: any[]) {
  if (!Array.isArray(rawLessons)) return [];
  return rawLessons
    .filter((l) => l && (l.youtubeUrl || l.videoId || l.titleEn || l.titleAm))
    .map((l, idx) => ({
      id: String(l.id || `lesson-${idx + 1}`),
      titleAm: String(l.titleAm || l.titleEn || `ክፍል ${idx + 1}`).trim(),
      titleEn: String(l.titleEn || l.titleAm || `Lesson ${idx + 1}`).trim(),
      youtubeUrl: String(l.youtubeUrl || "").trim(),
      videoId:
        String(l.videoId || "").trim() ||
        extractYouTubeVideoId(String(l.youtubeUrl || "")),
      duration: String(l.duration || "").trim(),
      isFreePreview: Boolean(l.isFreePreview),
    }));
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isAdmin(session))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const merged = await getWebCourses(true);
    const courses = merged.map((c) => ({
      id: c.id,
      titleAm: c.title.am,
      titleEn: c.title.en,
      descriptionAm: c.description.am,
      descriptionEn: c.description.en,
      icon: c.icon,
      durationAm: c.duration.am,
      durationEn: c.duration.en,
      levelAm: c.level.am,
      levelEn: c.level.en,
      fee: c.fee,
      youtubePlaylistId: c.youtubePlaylistId,
      lessons: c.lessons,
      gradient: c.gradient,
      highlightsAm: c.highlights.map((h) => h.am),
      highlightsEn: c.highlights.map((h) => h.en),
      status: c.status,
    }));
    return NextResponse.json({ courses });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isAdmin(session))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    if (!body.titleEn?.trim() || !body.titleAm?.trim()) {
      return NextResponse.json({ error: "Titles required" }, { status: 400 });
    }

    const sheet = await ensureWebCoursesSheet();
    const id =
      body.courseId ||
      `${body.titleEn
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}-${Date.now().toString().slice(-4)}`;

    const lessons = normalizeLessons(body.lessons || []);

    await sheet.addRow({
      Course_ID: id,
      Title_Am: body.titleAm.trim(),
      Title_En: body.titleEn.trim(),
      Description_Am: String(body.descriptionAm || "").trim(),
      Description_En: String(body.descriptionEn || "").trim(),
      Icon: body.icon || "📚",
      Duration_Am: String(body.durationAm || "").trim(),
      Duration_En: String(body.durationEn || "").trim(),
      Level_Am: String(body.levelAm || "").trim(),
      Level_En: String(body.levelEn || "").trim(),
      Fee: Number(body.fee) || 0,
      YouTube_Playlist_ID: String(body.youtubePlaylistId || "").trim(),
      YouTube_Lessons_JSON: JSON.stringify(lessons),
      Gradient: body.gradient || "from-emerald-500 to-teal-600",
      Highlights_Am: JSON.stringify(body.highlightsAm || []),
      Highlights_En: JSON.stringify(body.highlightsEn || []),
      Updated_At: new Date().toISOString(),
      Status: "active",
    });

    invalidateSheetCache(WEB_COURSES_SHEET);
    return NextResponse.json({ ok: true, id });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isAdmin(session))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    const id = String(body.id || body.courseId || "").trim();
    if (!id) {
      return NextResponse.json(
        { error: "Course ID required" },
        { status: 400 }
      );
    }

    const sheet = await ensureWebCoursesSheet();
    const rows = await sheet.getRows();
    let row = rows.find((r) => String(r.get("Course_ID")) === id);

    // ነባር default course በ Sheet ውስጥ ገና ከሌለ መጀመሪያ ወደ Sheet ያስገባዋል (ሳይጠፋ እንዲታረም)
    if (!row) {
      await sheet.addRow({
        Course_ID: id,
        Title_Am: body.titleAm || "",
        Title_En: body.titleEn || "",
        Description_Am: body.descriptionAm || "",
        Description_En: body.descriptionEn || "",
        Icon: body.icon || "📚",
        Duration_Am: body.durationAm || "",
        Duration_En: body.durationEn || "",
        Level_Am: body.levelAm || "",
        Level_En: body.levelEn || "",
        Fee: Number(body.fee) || 0,
        YouTube_Playlist_ID: body.youtubePlaylistId || "",
        YouTube_Lessons_JSON: JSON.stringify(
          normalizeLessons(body.lessons || [])
        ),
        Gradient: body.gradient || "from-slate-500 to-slate-700",
        Highlights_Am: JSON.stringify(body.highlightsAm || []),
        Highlights_En: JSON.stringify(body.highlightsEn || []),
        Updated_At: new Date().toISOString(),
        Status: body.status || "active",
      });
      invalidateSheetCache(WEB_COURSES_SHEET);
      return NextResponse.json({ ok: true });
    }

    if (body.titleAm !== undefined) row.set("Title_Am", body.titleAm);
    if (body.titleEn !== undefined) row.set("Title_En", body.titleEn);
    if (body.descriptionAm !== undefined)
      row.set("Description_Am", body.descriptionAm);
    if (body.descriptionEn !== undefined)
      row.set("Description_En", body.descriptionEn);
    if (body.icon !== undefined) row.set("Icon", body.icon);
    if (body.durationAm !== undefined) row.set("Duration_Am", body.durationAm);
    if (body.durationEn !== undefined) row.set("Duration_En", body.durationEn);
    if (body.levelAm !== undefined) row.set("Level_Am", body.levelAm);
    if (body.levelEn !== undefined) row.set("Level_En", body.levelEn);
    if (body.fee !== undefined) row.set("Fee", Number(body.fee) || 0);
    if (body.youtubePlaylistId !== undefined) {
      row.set("YouTube_Playlist_ID", body.youtubePlaylistId);
    }
    if (body.lessons !== undefined) {
      row.set(
        "YouTube_Lessons_JSON",
        JSON.stringify(normalizeLessons(body.lessons))
      );
    }
    if (body.gradient !== undefined) row.set("Gradient", body.gradient);
    if (body.highlightsAm !== undefined) {
      row.set("Highlights_Am", JSON.stringify(body.highlightsAm));
    }
    if (body.highlightsEn !== undefined) {
      row.set("Highlights_En", JSON.stringify(body.highlightsEn));
    }
    if (body.status !== undefined) row.set("Status", body.status);
    row.set("Updated_At", new Date().toISOString());

    await row.save();
    invalidateSheetCache(WEB_COURSES_SHEET);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isAdmin(session))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "Course ID required" },
        { status: 400 }
      );
    }

    const sheet = await ensureWebCoursesSheet();
    const rows = await sheet.getRows();
    const row = rows.find((r) => String(r.get("Course_ID")) === String(id));
    if (!row) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    await row.delete();
    invalidateSheetCache(WEB_COURSES_SHEET);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
