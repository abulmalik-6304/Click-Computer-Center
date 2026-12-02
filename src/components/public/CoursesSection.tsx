// src/components/public/CoursesSection.tsx
"use client";

import { useEffect, useState } from "react";
import { COURSES } from "@/lib/courses";
import type { WebCourse } from "@/lib/web-courses";
import { useLanguage } from "./LanguageProvider";
import Link from "next/link";

export default function CoursesSection({
  courses: propCourses,
}: {
  courses?: WebCourse[];
}) {
  const { lang, t } = useLanguage();
  const [list, setList] = useState<any[]>(
    propCourses && propCourses.length > 0 ? propCourses : COURSES
  );

  useEffect(() => {
    if (propCourses && propCourses.length > 0) {
      setList(propCourses);
      return;
    }
    fetch("/api/courses")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.courses) && d.courses.length > 0) {
          setList(d.courses);
        }
      })
      .catch(() => {});
  }, [propCourses]);

  return (
    <section className="bg-gradient-to-b from-white to-slate-50 py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900">
            {t("courses.title")}
          </h2>
          <p className="mt-3 text-slate-600 max-w-2xl mx-auto">
            {t("courses.subtitle")}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {list.map((course) => (
            <div
              key={course.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-xl transition group flex flex-col justify-between"
            >
              <div>
                <div
                  className={`bg-gradient-to-br ${course.gradient} p-6 text-white`}
                >
                  <div className="text-5xl mb-2">{course.icon}</div>
                  <h3 className="font-bold text-lg leading-tight">
                    {course.title[lang]}
                  </h3>
                </div>

                <div className="p-4">
                  <p className="text-sm text-slate-600 line-clamp-3">
                    {course.description[lang]}
                  </p>

                  <div className="mt-3 space-y-1 text-xs text-slate-500">
                    <p>
                      ⏱ {t("courses.duration")}:{" "}
                      <strong className="text-slate-700">
                        {course.duration[lang]}
                      </strong>
                    </p>
                    <p>
                      📊 {t("courses.level")}:{" "}
                      <strong className="text-slate-700">
                        {course.level[lang]}
                      </strong>
                    </p>
                    {Array.isArray(course.lessons) &&
                      course.lessons.length > 0 && (
                        <p>
                          🎥{" "}
                          <strong className="text-emerald-700">
                            {course.lessons.length}{" "}
                            {lang === "am" ? "የቪዲዮ ትምህርቶች" : "Video Lessons"}
                          </strong>
                        </p>
                      )}
                  </div>
                </div>
              </div>

              <div className="px-4 pb-4">
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500">
                      {t("courses.fee")}
                    </p>
                    <p className="text-xl font-bold text-emerald-600">
                      {Number(course.fee || 0).toLocaleString()}
                      <span className="text-xs text-slate-400 ml-1">ETB</span>
                    </p>
                  </div>
                </div>

                <Link
                  href={`/courses/${course.id}`}
                  className="mt-3 block w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg text-center transition"
                >
                  {t("courses.enroll")} →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
