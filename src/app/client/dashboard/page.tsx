// src/app/client/dashboard/page.tsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSheet } from "@/lib/google-sheets";
import {
  ensureEnrollmentsSheet,
  ensureInstructorsSheet,
} from "@/lib/web-courses";
import {
  CLIENT_COOKIE_NAME,
  verifyClientSession,
} from "@/lib/client-auth";
import {
  getUserNotifications,
} from "@/lib/notifications";
import ClientDashboardClient from "./ClientDashboardClient";

export const dynamic = "force-dynamic";

async function resolveClientEmail(): Promise<string> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(CLIENT_COOKIE_NAME)?.value || "";
  const authFlag = cookieStore.get("client_auth")?.value || "";
  const emailCookie = cookieStore.get("client_email")?.value || "";

  if (sessionCookie) {
    const session = verifyClientSession(sessionCookie);
    if (session?.email) return session.email.toLowerCase().trim();
  }
  if (authFlag === "true" && emailCookie) {
    return emailCookie.toLowerCase().trim();
  }
  return "";
}

async function loadDashboardData() {
  const email = await resolveClientEmail();
  if (!email) {
    return { authenticated: false };
  }

  // ✅ 1. ደንበኛ መረጃ
  let customer: any = null;
  try {
    const webSheet = await getSheet("Web_Customers_TBL");
    const webRows = await webSheet.getRows();
    const webRow = webRows.find(
      (r) => String(r.get("Email") || "").toLowerCase().trim() === email
    );
    if (webRow) {
      const o = webRow.toObject() as any;
      customer = {
        customerId: String(o.Customer_ID || ""),
        fullName: String(o.Full_Name || ""),
        email: String(o.Email || email),
        phone: String(o.Phone || ""),
        city: String(o.City || ""),
        address: String(o.Address || ""),
        avatarUrl: String(o.Avatar_URL || ""),
        about: String(o.About || ""),
        bankName: String(o.Bank_Name || ""),
        accountName: String(o.Account_Name || ""),
        accountNumber: String(o.Account_Number || ""),
      };
    }
  } catch {}

  if (!customer) {
    return { authenticated: false };
  }

  // ✅ 2. Enrollments
  let enrollments: any[] = [];
  try {
    const enrSheet = await ensureEnrollmentsSheet();
    const enrRows = await enrSheet.getRows();
    enrollments = enrRows
      .map((r) => r.toObject() as any)
      .filter((o) => String(o.Email || "").toLowerCase().trim() === email)
      .map((o) => ({
        enrollmentId: String(o.Enrollment_ID || ""),
        courseId: String(o.Course_ID || ""),
        courseTitle: String(o.Course_Title || ""),
        batchId: String(o.Batch_ID || ""),
        startDate: String(o.Start_Date || ""),
        endDate: String(o.End_Date || ""),
        totalFee: Number(o.Total_Fee || 0),
        paidAmount: Number(o.Paid_Amount || 0),
        remainingBalance: Number(o.Remaining_Balance || 0),
        paymentStatus: String(o.Payment_Status || "unpaid"),
        enrollmentStatus: String(o.Enrollment_Status || "pending"),
        instructorRemark: String(o.Instructor_Remark || ""),
        certificateStatus: String(o.Certificate_Status || "pending"),
        score: String(o.Score || ""),
        grade: String(o.Grade || ""),
        enrolledDate: String(o.Enrolled_At || "").slice(0, 10),
      }));
  } catch {}

  // ✅ 3. አሰልጣኝነት
  let instructor: any = null;
  let isInstructor = false;
  try {
    const instSheet = await ensureInstructorsSheet();
    const instRows = await instSheet.getRows();
    const instRow = instRows.find(
      (r) => String(r.get("Email") || "").toLowerCase().trim() === email
    );
    if (instRow) {
      const o = instRow.toObject() as any;
      const status = String(o.Status || "").toLowerCase().trim();
      if (status === "active" || status === "approved") {
        isInstructor = true;
        instructor = {
          instructorId: String(o.Instructor_ID || ""),
          fullName: String(o.Full_Name || ""),
          email: String(o.Email || ""),
          phone: String(o.Phone || ""),
          specialization: String(o.Specialization || ""),
          assignedCourseIds: String(o.Assigned_Course_IDs || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          canGrade: String(o.Can_Grade || "TRUE").toUpperCase() === "TRUE",
          status,
          revenueShareMode: String(o.Revenue_Share_Mode || "internal"),
          balanceEarned: Number(o.Balance_Earned || 0),
          balanceWithdrawn: Number(o.Balance_Withdrawn || 0),
          pendingWithdrawal: Number(o.Pending_Withdrawal_Amount || 0),
          bankName: String(o.Bank_Name || customer.bankName || ""),
          accountName: String(o.Account_Name || customer.accountName || ""),
          accountNumber: String(o.Account_Number || customer.accountNumber || ""),
        };
      }
    }
  } catch {}

  // ✅ 4. Orders (ዲጂታል እና ፊዚካል ሁለቱም)
  let orders: any[] = [];
  try {
    const dOrdSheet = await getSheet("Digital_Orders_TBL").catch(() => null);
    if (dOrdSheet) {
      const rows = await dOrdSheet.getRows();
      orders = rows
        .map((r) => r.toObject() as any)
        .filter(
          (o) =>
            String(o.Customer_Email || "").toLowerCase().trim() === email
        )
        .map((o) => ({
          id: String(o.Order_ID || ""),
          productId: String(o.Product_ID || ""),
          productTitle: String(o.Product_Title || ""),
          price: Number(o.Price || 0),
          paymentMethod: String(o.Payment_Method || ""),
          paymentReference: String(o.Payment_Reference || ""),
          status: String(o.Status || "pending"),
          notes: String(o.Notes || ""),
          createdAt: String(o.Created_At || ""),
          downloadToken: String(o.Download_Token || ""),
          downloadCount: Number(o.Download_Count || 0),
          downloadLimit: Number(o.Download_Limit || 0),
        }));
    }
  } catch {}

  // ✅ 5. Notifications
  let notifications: any[] = [];
  try {
    notifications = await getUserNotifications(email, 30);
  } catch {}

  return {
    authenticated: true,
    customer,
    enrollments,
    orders,
    instructor,
    isInstructor,
    notifications,
  };
}

export default async function ClientDashboardPage() {
  const data = await loadDashboardData();

  if (!data.authenticated) {
    redirect("/client/login");
  }

  return (
    <ClientDashboardClient
      customer={data.customer}
      enrollments={data.enrollments || []}
      orders={data.orders || []}
      instructor={data.instructor}
      isInstructor={data.isInstructor || false}
      notifications={data.notifications || []}
    />
  );
}
