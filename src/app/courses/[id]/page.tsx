// src/app/courses/[id]/page.tsx
import { LanguageProvider } from "@/components/public/LanguageProvider";
import PublicNav from "@/components/public/PublicNav";
import PublicFooter from "@/components/public/PublicFooter";
import CourseDetailClient from "./CourseDetailClient";
import { getWebCourseById, getWebCourses } from "@/lib/web-courses";
import { notFound } from "next/navigation";

export const revalidate = 60;

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [course, allCourses] = await Promise.all([
    getWebCourseById(id),
    getWebCourses(),
  ]);
  if (!course) notFound();

  return (
    <LanguageProvider>
      <PublicNav />
      <CourseDetailClient course={course} allCourses={allCourses} />
      <PublicFooter />
    </LanguageProvider>
  );
}
