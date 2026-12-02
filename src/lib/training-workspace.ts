// src/lib/training-workspace.ts
import { getSheet } from "@/lib/google-sheets";

export {
  getClassroomAccessState,
  extractYouTubeId,
  mergeAssessmentScore,
} from "@/lib/classroom-helpers";

export const MATERIALS_SHEET = "Course_Materials_TBL";
export const MESSAGES_SHEET = "Course_Messages_TBL";
export const SUBMISSIONS_SHEET = "Course_Submissions_TBL";

const MATERIAL_HEADERS = [
  "Material_ID",
  "Course_ID",
  "Batch_ID",
  "Instructor_ID",
  "Kind",
  "Title",
  "Body_Text",
  "Image_URL",
  "YouTube_URL",
  "Resource_Link",
  "Questions_JSON",
  "Created_At",
];

const MESSAGE_HEADERS = [
  "Message_ID",
  "Course_ID",
  "Batch_ID",
  "Enrollment_ID",
  "Sender_Role",
  "Sender_Name",
  "Text",
  "Created_At",
];

const SUBMISSION_HEADERS = [
  "Submission_ID",
  "Material_ID",
  "Course_ID",
  "Batch_ID",
  "Enrollment_ID",
  "Student_Name",
  "Answers_JSON",
  "Auto_Score",
  "Max_Score",
  "Percentage_100",
  "Instructor_Feedback",
  "Submitted_At",
];

async function ensureSheetWithHeaders(title: string, headers: string[]) {
  const sheet = await getSheet(title);
  try {
    await sheet.loadHeaderRow();
  } catch {
    await sheet.setHeaderRow(headers);
  }
  const current = sheet.headerValues || [];
  const missing = headers.filter((h) => !current.includes(h));
  if (missing.length > 0) {
    await sheet.setHeaderRow([...current, ...missing]);
  }
  return sheet;
}

export function ensureMaterialsSheet() {
  return ensureSheetWithHeaders(MATERIALS_SHEET, MATERIAL_HEADERS);
}

export function ensureMessagesSheet() {
  return ensureSheetWithHeaders(MESSAGES_SHEET, MESSAGE_HEADERS);
}

export function ensureSubmissionsSheet() {
  return ensureSheetWithHeaders(SUBMISSIONS_SHEET, SUBMISSION_HEADERS);
}
