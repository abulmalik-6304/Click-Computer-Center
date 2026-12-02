// src/app/api/courses/instructors/route.ts
import { NextRequest, NextResponse } from "next/server";
import { ensureInstructorsSheet } from "@/lib/web-courses";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const courseId = String(searchParams.get("courseId") || "").trim();

    const sheet = await ensureInstructorsSheet();
    const rows = await sheet.getRows();

    const instructors = rows
      .map((r) => {
        const o = r.toObject() as any;
        const assigned = String(o.Assigned_Course_IDs || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        return {
          instructorId: String(o.Instructor_ID || ""),
          fullName: String(o.Full_Name || ""),
          specialization: String(o.Specialization || ""),
          photoUrl: String(o.Photo_URL || ""),
          status: String(o.Status || "").toLowerCase(),
          assignedCourseIds: assigned,
        };
      })
      .filter((inst) => {
        if (inst.status !== "active") return false;
        if (!courseId) return true;
        return (
          inst.assignedCourseIds.length === 0 ||
          inst.assignedCourseIds.includes(courseId)
        );
      });

    return NextResponse.json({ instructors });
  } catch (e: any) {
    return NextResponse.json({ instructors: [] });
  }
}
