// src/app/api/courses/route.ts
import { NextResponse } from "next/server";
import { getWebCourses } from "@/lib/web-courses";

export const revalidate = 60;

export async function GET() {
  const courses = await getWebCourses(false);
  return NextResponse.json({ courses });
}
