// src/app/api/courses/classroom/route.ts
import { NextRequest, NextResponse } from "next/server";
import {
  ensureMaterialsSheet,
  ensureMessagesSheet,
  ensureSubmissionsSheet,
  getClassroomAccessState,
  mergeAssessmentScore,
  MATERIALS_SHEET,
  MESSAGES_SHEET,
  SUBMISSIONS_SHEET,
} from "@/lib/training-workspace";
import {
  ensureEnrollmentsSheet,
  ENROLLMENTS_SHEET,
} from "@/lib/web-courses";
import { invalidateSheetCache } from "@/lib/google-sheets";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const courseId = String(searchParams.get("courseId") || "").trim();
    const batchId = String(searchParams.get("batchId") || "").trim();
    const enrollmentId = String(searchParams.get("enrollmentId") || "").trim();

    if (!courseId) {
      return NextResponse.json({ error: "courseId required" }, { status: 400 });
    }

    const [mSheet, msgSheet, subSheet] = await Promise.all([
      ensureMaterialsSheet(),
      ensureMessagesSheet(),
      ensureSubmissionsSheet(),
    ]);

    const [mRows, msgRows, subRows] = await Promise.all([
      mSheet.getRows(),
      msgSheet.getRows(),
      subSheet.getRows(),
    ]);

    const materials = mRows
      .map((r) => {
        const o = r.toObject() as any;
        let questions = [];
        try {
          questions = JSON.parse(o.Questions_JSON || "[]");
        } catch {}
        return {
          id: String(o.Material_ID || ""),
          courseId: String(o.Course_ID || ""),
          batchId: String(o.Batch_ID || ""),
          instructorId: String(o.Instructor_ID || ""),
          kind: String(o.Kind || "lesson"),
          title: String(o.Title || ""),
          bodyText: String(o.Body_Text || ""),
          imageUrl: String(o.Image_URL || ""),
          youtubeUrl: String(o.YouTube_URL || ""),
          resourceLink: String(o.Resource_Link || ""),
          questions: Array.isArray(questions) ? questions : [],
          createdAt: String(o.Created_At || ""),
        };
      })
      .filter(
        (m) =>
          m.courseId === courseId &&
          (!batchId || !m.batchId || m.batchId === batchId)
      );

    const messages = msgRows
      .map((r) => {
        const o = r.toObject() as any;
        return {
          id: String(o.Message_ID || ""),
          courseId: String(o.Course_ID || ""),
          batchId: String(o.Batch_ID || ""),
          enrollmentId: String(o.Enrollment_ID || ""),
          senderRole: String(o.Sender_Role || "student"),
          senderName: String(o.Sender_Name || ""),
          text: String(o.Text || ""),
          createdAt: String(o.Created_At || ""),
        };
      })
      .filter(
        (msg) =>
          msg.courseId === courseId &&
          (!batchId || !msg.batchId || msg.batchId === batchId) &&
          (!msg.enrollmentId ||
            !enrollmentId ||
            msg.enrollmentId === enrollmentId)
      );

    const submissions = subRows
      .map((r) => {
        const o = r.toObject() as any;
        return {
          id: String(o.Submission_ID || ""),
          materialId: String(o.Material_ID || ""),
          courseId: String(o.Course_ID || ""),
          batchId: String(o.Batch_ID || ""),
          enrollmentId: String(o.Enrollment_ID || ""),
          studentName: String(o.Student_Name || ""),
          autoScore: Number(o.Auto_Score || 0),
          maxScore: Number(o.Max_Score || 0),
          percentage100: Number(o.Percentage_100 || 0),
          submittedAt: String(o.Submitted_At || ""),
        };
      })
      .filter(
        (sub) =>
          sub.courseId === courseId &&
          (!enrollmentId || sub.enrollmentId === enrollmentId)
      );

    return NextResponse.json({ materials, messages, submissions });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = String(body.action || "");
    const now = new Date().toISOString();

    if (action === "post_material") {
      const mSheet = await ensureMaterialsSheet();
      const id = `MAT-${Date.now()}`;
      await mSheet.addRow({
        Material_ID: id,
        Course_ID: String(body.courseId || "").trim(),
        Batch_ID: String(body.batchId || "").trim(),
        Instructor_ID: String(body.instructorId || "").trim(),
        Kind: String(body.kind || "lesson"),
        Title: String(body.title || "").trim(),
        Body_Text: String(body.bodyText || "").trim(),
        Image_URL: String(body.imageUrl || "").trim(),
        YouTube_URL: String(body.youtubeUrl || "").trim(),
        Resource_Link: String(body.resourceLink || "").trim(),
        Questions_JSON: JSON.stringify(body.questions || []),
        Created_At: now,
      });
      invalidateSheetCache(MATERIALS_SHEET);
      return NextResponse.json({ ok: true, id });
    }

    if (action === "send_message") {
      const msgSheet = await ensureMessagesSheet();
      const id = `MSG-${Date.now()}`;
      await msgSheet.addRow({
        Message_ID: id,
        Course_ID: String(body.courseId || "").trim(),
        Batch_ID: String(body.batchId || "").trim(),
        Enrollment_ID: String(body.enrollmentId || "").trim(),
        Sender_Role: String(body.senderRole || "student"),
        Sender_Name: String(body.senderName || "").trim(),
        Text: String(body.text || "").trim(),
        Created_At: now,
      });
      invalidateSheetCache(MESSAGES_SHEET);
      return NextResponse.json({ ok: true, id });
    }

    if (action === "submit_work") {
      const enrollmentId = String(body.enrollmentId || "").trim();
      const enrSheet = await ensureEnrollmentsSheet();
      const enrRows = await enrSheet.getRows();
      const enrRow = enrRows.find(
        (r) => String(r.get("Enrollment_ID") || "").trim() === enrollmentId
      );

      if (!enrRow) {
        return NextResponse.json(
          { ok: false, error: "Enrollment not found" },
          { status: 404 }
        );
      }

      const eo = enrRow.toObject() as any;
      const access = getClassroomAccessState({
        enrollmentStatus: eo.Enrollment_Status,
        certificateStatus: eo.Certificate_Status,
        startDate: eo.Start_Date,
        endDate: eo.End_Date,
      });

      if (!access.isOpen) {
        return NextResponse.json(
          { ok: false, error: access.labelAm },
          { status: 403 }
        );
      }

      const questions: Array<{ id: string; prompt: string; maxPoints: number }> =
        Array.isArray(body.questions) ? body.questions : [];
      const answers: Record<string, string> = body.answers || {};

      let earned = 0;
      let maxScore = 0;
      for (const q of questions) {
        const pts = Math.max(1, Number(q.maxPoints) || 10);
        maxScore += pts;
        const ans = String(answers[q.id] || "").trim();
        if (ans.length > 0) earned += pts;
      }
      if (maxScore === 0) {
        maxScore = Number(body.maxScore || 20);
        earned = String(body.workText || "").trim().length > 0 ? maxScore : 0;
      }

      const pct100 = Math.round((earned / maxScore) * 100);
      const subSheet = await ensureSubmissionsSheet();
      const subId = `SUB-${Date.now()}`;

      await subSheet.addRow({
        Submission_ID: subId,
        Material_ID: String(body.materialId || ""),
        Course_ID: String(eo.Course_ID || ""),
        Batch_ID: String(eo.Batch_ID || ""),
        Enrollment_ID: enrollmentId,
        Student_Name: String(eo.Student_Name || ""),
        Answers_JSON: JSON.stringify({ answers, workText: body.workText || "" }),
        Auto_Score: earned,
        Max_Score: maxScore,
        Percentage_100: pct100,
        Instructor_Feedback: "",
        Submitted_At: now,
      });
      invalidateSheetCache(SUBMISSIONS_SHEET);

      const merged = mergeAssessmentScore(
        String(eo.Assessments_JSON || "[]"),
        String(body.materialTitle || "Course Assignment/Quiz"),
        earned,
        maxScore
      );

      enrRow.set("Assessments_JSON", merged.assessmentsJson);
      enrRow.set("Score", merged.score);
      enrRow.set("Grade", merged.grade);
      enrRow.set("Updated_At", now);
      await enrRow.save();
      invalidateSheetCache(ENROLLMENTS_SHEET);

      return NextResponse.json({
        ok: true,
        subId,
        earned,
        maxScore,
        percentage100: pct100,
        overallScore: merged.score,
        grade: merged.grade,
      });
    }

    return NextResponse.json({ ok: false, error: "Invalid action" }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
