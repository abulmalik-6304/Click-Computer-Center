// src/app/courses/certificate/[id]/page.tsx
import { ensureEnrollmentsSheet } from "@/lib/web-courses";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function CertificatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const sheet = await ensureEnrollmentsSheet();
  const rows = await sheet.getRows();
  const row = rows.find(
    (r) =>
      String(r.get("Enrollment_ID")) === id ||
      String(r.get("Certificate_ID")) === id
  );

  if (!row || String(row.get("Certificate_Status")) !== "issued") {
    notFound();
  }

  const studentName = String(row.get("Student_Name") || "");
  const studentNameAm = String(row.get("Student_Name_Am") || "");
  const courseTitle = String(row.get("Course_Title") || "");
  const score = String(row.get("Score") || "");
  const grade = String(row.get("Grade") || "");
  const certId = String(row.get("Certificate_ID") || "");
  const issuedAt = String(row.get("Certificate_Issued_At") || "").slice(0, 10);

  return (
    <main className="min-h-screen bg-slate-100 py-10 px-4 flex flex-col items-center">
      <div className="max-w-4xl w-full bg-white border-8 border-double border-emerald-700 rounded-2xl p-8 sm:p-14 shadow-2xl text-center space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-bold tracking-widest uppercase text-emerald-700">
            Click Computer Center · ክሊክ ኮምፒውተር ሴንተር
          </p>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-slate-900">
            Certificate of Completion
          </h1>
          <p className="text-sm text-slate-500">የስልጠና ማጠናቀቂያ ሰርትፊኬት</p>
        </div>

        <p className="text-slate-600 text-sm">This is to certify that</p>

        <div>
          <p className="text-3xl sm:text-4xl font-bold text-emerald-800 underline decoration-amber-400">
            {studentName}
          </p>
          {studentNameAm && (
            <p className="text-xl font-semibold text-slate-700 mt-1">
              {studentNameAm}
            </p>
          )}
        </div>

        <p className="text-slate-600 text-sm max-w-xl mx-auto leading-relaxed">
          has successfully completed the practical and theoretical training
          program in
        </p>

        <p className="text-2xl font-bold text-slate-900">{courseTitle}</p>

        {score && (
          <p className="text-sm font-semibold text-slate-700">
            Final Score: <span className="text-emerald-700">{score}/100</span>{" "}
            {grade ? `(Grade: ${grade})` : ""}
          </p>
        )}

        <div className="pt-8 border-t border-slate-200 flex flex-wrap justify-between items-end text-xs text-slate-600 gap-4">
          <div className="text-left">
            <p className="font-bold text-slate-800">Certificate ID: {certId}</p>
            <p>Issued Date: {issuedAt}</p>
          </div>
          <div className="text-right">
            <p className="font-bold text-slate-900 border-t border-slate-400 pt-1 px-4">
              Director, Click Computer Center
            </p>
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-500 mt-4 print:hidden">
        💡 Press <strong>Ctrl + P</strong> (or Cmd + P) to print or save as PDF.
      </p>
    </main>
  );
}
