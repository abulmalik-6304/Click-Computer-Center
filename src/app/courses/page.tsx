// src/app/courses/page.tsx
import { LanguageProvider } from "@/components/public/LanguageProvider";
import PublicNav from "@/components/public/PublicNav";
import PublicFooter from "@/components/public/PublicFooter";
import CoursesListClient from "./CoursesListClient";
import { getWebCourses } from "@/lib/web-courses";

export const revalidate = 60;

export default async function CoursesPage() {
  const courses = await getWebCourses();

  return (
    <LanguageProvider>
      <PublicNav />
      <CoursesListClient initialCourses={courses} />
      <PublicFooter />
    </LanguageProvider>
  );
}
