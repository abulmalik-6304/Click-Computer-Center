// src/app/client/dashboard/page.tsx
import { redirect } from "next/navigation";
import { getServerClientSession } from "@/lib/client-auth";
import { getSheet, SHEETS } from "@/lib/google-sheets";
import { LanguageProvider } from "@/components/public/LanguageProvider";
import PublicNav from "@/components/public/PublicNav";
import PublicFooter from "@/components/public/PublicFooter";
import ClientDashboardClient from "./ClientDashboardClient";

export const dynamic = "force-dynamic";

function normalizePhone(val: unknown): string {
  return String(val || "").replace(/[\s\-()]/g, "");
}

export default async function ClientDashboardPage() {
  const session = await getServerClientSession();
  if (!session) {
    redirect("/client/login?next=/client/dashboard");
  }

  let customerData: any = {
    customerId: session.customerId,
    fullName: session.fullName,
    email: session.email,
    phone: session.phone || "",
    address: "",
    city: session.city || "",
    avatarUrl: "",
    about: "",
    status: "Active",
  };

  try {
    const custSheet = await getSheet(SHEETS.WEB_CUSTOMERS);
    const rows = await custSheet.getRows();
    const found = rows.find(
      (r) =>
        String(r.get("Customer_ID") || "").trim() === session.customerId ||
        String(r.get("Email") || "").trim().toLowerCase() ===
          session.email.toLowerCase()
    );
    if (found) {
      customerData = {
        customerId: String(found.get("Customer_ID") || session.customerId).trim(),
        fullName: String(found.get("Full_Name") || session.fullName).trim(),
        email: String(found.get("Email") || session.email).trim(),
        phone: String(found.get("Phone") || session.phone || "").trim(),
        address: String(found.get("Address") || "").trim(),
        city: String(found.get("City") || session.city || "").trim(),
        avatarUrl: String(found.get("Avatar_URL") || "").trim(),
        about: String(found.get("About") || "").trim(),
        status: String(found.get("Status") || "Active").trim(),
      };
    }
  } catch {
    /* fallback */
  }

  const custId = customerData.customerId.trim();
  const emailLower = customerData.email.trim().toLowerCase();
  const phoneClean = normalizePhone(customerData.phone);

  // 1. Digital Orders from Digital_Orders_TBL (with Download_Token, Status, Notes)
  let digitalOrders: any[] = [];
  try {
    const digOrderSheet = await getSheet("Digital_Orders_TBL");
    const rows = await digOrderSheet.getRows();
    digitalOrders = rows
      .filter((r) => {
        const rCustId = String(r.get("Customer_ID") || "").trim();
        const rEmail = String(r.get("Customer_Email") || "")
          .trim()
          .toLowerCase();
        const rPhone = normalizePhone(r.get("Customer_Phone"));
        return (
          (custId && rCustId && rCustId === custId) ||
          (emailLower && rEmail && rEmail === emailLower) ||
          (phoneClean && rPhone && rPhone === phoneClean)
        );
      })
      .map((r, idx) => {
        const statusRaw = String(r.get("Status") || "pending").trim();
        const statusLower = statusRaw.toLowerCase();
        const token = String(r.get("Download_Token") || "").trim();
        const downloadCount = Number(r.get("Download_Count") || 0);
        const rawLimit = r.get("Download_Limit");
        const downloadLimit =
          rawLimit === undefined || rawLimit === null || String(rawLimit).trim() === ""
            ? 0
            : Number(rawLimit || 0);

        const canDownload =
          statusLower === "approved" &&
          Boolean(token) &&
          (downloadLimit <= 0 || downloadCount < downloadLimit);

        return {
          id: String(r.get("Order_ID") || `DIG-ORD-${idx + 1}`).trim(),
          productId: String(r.get("Product_ID") || "").trim(),
          itemName: String(r.get("Product_Title") || "Digital Product").trim(),
          type: "Digital",
          amount: Number(r.get("Payment_Amount") || r.get("Price") || 0),
          paymentMethod: String(r.get("Payment_Method") || "").trim(),
          paymentReference: String(r.get("Payment_Reference") || "").trim(),
          status: statusRaw,
          statusLower,
          downloadToken: token,
          downloadUrl: canDownload
            ? `/api/download/${encodeURIComponent(token)}`
            : "",
          downloadCount,
          downloadLimit,
          date: String(r.get("Created_At") || r.get("Approved_At") || "").trim(),
          notes: String(r.get("Notes") || "").trim(),
        };
      })
      .reverse();
  } catch {
    digitalOrders = [];
  }

  // 2. Other Orders / Payments from SHEETS.PAYMENTS
  let otherOrders: any[] = [];
  try {
    const paySheet = await getSheet(SHEETS.PAYMENTS);
    const rows = await paySheet.getRows();
    otherOrders = rows
      .filter((r) => {
        const rEmail = String(
          r.get("Email") || r.get("Customer_Email") || ""
        )
          .trim()
          .toLowerCase();
        const rCustId = String(r.get("Customer_ID") || "").trim();
        const rPhone = normalizePhone(r.get("Phone") || r.get("Customer_Phone"));
        return (
          (custId && rCustId && rCustId === custId) ||
          (emailLower && rEmail && rEmail === emailLower) ||
          (phoneClean && rPhone && rPhone === phoneClean)
        );
      })
      .map((r, idx) => {
        const statusRaw = String(r.get("Status") || "Pending").trim();
        return {
          id: String(
            r.get("Payment_ID") || r.get("Order_ID") || `ORD-${idx + 1}`
          ).trim(),
          itemName: String(
            r.get("Item_Name") ||
              r.get("Product_Name") ||
              r.get("Description") ||
              "Order"
          ).trim(),
          type: String(r.get("Type") || r.get("Order_Type") || "Order").trim(),
          amount: Number(r.get("Amount") || r.get("Total") || 0),
          status: statusRaw,
          statusLower: statusRaw.toLowerCase(),
          receiptUrl: String(
            r.get("Receipt_URL") || r.get("Proof_URL") || ""
          ).trim(),
          downloadUrl: String(
            r.get("Download_URL") || r.get("File_URL") || ""
          ).trim(),
          date: String(r.get("Date") || r.get("Created_At") || "").trim(),
          notes: String(r.get("Notes") || "").trim(),
        };
      })
      .reverse();
  } catch {
    otherOrders = [];
  }

  const orders = [...digitalOrders, ...otherOrders];

  // 3. Courses from Web_Courses_TBL
  let courses: any[] = [];
  try {
    const courseSheet = await getSheet(SHEETS.WEB_COURSES);
    const rows = await courseSheet.getRows();
    courses = rows
      .filter((r) => {
        const st = String(r.get("Status") || "Active").trim().toLowerCase();
        return st !== "inactive" && st !== "archived";
      })
      .map((r) => ({
        courseId: String(r.get("Course_ID") || "").trim(),
        titleAm: String(r.get("Title_Am") || "").trim(),
        titleEn: String(r.get("Title_En") || "").trim(),
        descriptionAm: String(r.get("Description_Am") || "").trim(),
        descriptionEn: String(r.get("Description_En") || "").trim(),
        icon: String(r.get("Icon") || "🎓").trim(),
        durationAm: String(r.get("Duration_Am") || "").trim(),
        durationEn: String(r.get("Duration_En") || "").trim(),
        levelAm: String(r.get("Level_Am") || "").trim(),
        levelEn: String(r.get("Level_En") || "").trim(),
        fee: Number(r.get("Fee") || 0),
        youtubePlaylistId: String(r.get("YouTube_Playlist_ID") || "").trim(),
      }));
  } catch {
    courses = [];
  }

  // 4. Enrollments / Course Registrations from SHEETS.TRAINING
  let enrollments: any[] = [];
  try {
    const trainSheet = await getSheet(SHEETS.TRAINING);
    const rows = await trainSheet.getRows();
    enrollments = rows
      .filter((r) => {
        const rCustId = String(r.get("Customer_ID") || "").trim();
        const rEmail = String(r.get("Email") || "").trim().toLowerCase();
        const rPhone = normalizePhone(r.get("Phone"));
        return (
          (custId && rCustId && rCustId === custId) ||
          (emailLower && rEmail && rEmail === emailLower) ||
          (phoneClean && rPhone && rPhone === phoneClean)
        );
      })
      .map((r, idx) => ({
        id: String(r.get("Training_ID") || `TRN-${idx + 1}`).trim(),
        courseName: String(
          r.get("Course_Name") || r.get("Course") || ""
        ).trim(),
        status: String(r.get("Status") || "Enrolled").trim(),
        schedule: String(r.get("Schedule") || r.get("Batch") || "").trim(),
        feePaid: Number(
          r.get("Fee_Paid") ||
            r.get("Paid_Amount") ||
            r.get("Amount_Paid") ||
            r.get("Amount") ||
            0
        ),
        paymentStatus: String(r.get("Payment_Status") || "Pending").trim(),
        date: String(r.get("Date") || r.get("Created_At") || "").trim(),
        notes: String(r.get("Notes") || "").trim(),
      }))
      .reverse();
  } catch {
    enrollments = [];
  }

  return (
    <LanguageProvider>
      <PublicNav />
      <ClientDashboardClient
        customer={customerData}
        orders={orders}
        courses={courses}
        enrollments={enrollments}
      />
      <PublicFooter />
    </LanguageProvider>
  );
}
