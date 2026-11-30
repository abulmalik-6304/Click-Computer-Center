// src/app/client/dashboard/page.tsx
import { redirect } from "next/navigation";
import { getServerClientSession } from "@/lib/client-auth";
import { getSheet, SHEETS } from "@/lib/google-sheets";
import { LanguageProvider } from "@/components/public/LanguageProvider";
import PublicNav from "@/components/public/PublicNav";
import PublicFooter from "@/components/public/PublicFooter";
import ClientDashboardClient from "./ClientDashboardClient";

export const dynamic = "force-dynamic";

export default async function ClientDashboardPage() {
  const session = await getServerClientSession();
  if (!session) {
    redirect("/client/login?next=/client/dashboard");
  }

  // 1. Customer Profile (Web_Customers_TBL)
  let customerData: any = {
    customerId: session.customerId,
    fullName: session.fullName,
    email: session.email,
    phone: session.phone || "",
    address: "",
    city: session.city || "",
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
        customerId: String(found.get("Customer_ID") || session.customerId),
        fullName: String(found.get("Full_Name") || session.fullName),
        email: String(found.get("Email") || session.email),
        phone: String(found.get("Phone") || ""),
        address: String(found.get("Address") || ""),
        city: String(found.get("City") || ""),
        status: String(found.get("Status") || "Active"),
      };
    }
  } catch {
    /* fallback */
  }

  const emailLower = customerData.email.toLowerCase();
  const phoneClean = customerData.phone.replace(/\s+/g, "");

  // 2. Client Orders & Payments (Payments_TBL / Sales_TBL)
  let orders: any[] = [];
  try {
    const paySheet = await getSheet(SHEETS.PAYMENTS);
    const rows = await paySheet.getRows();
    orders = rows
      .filter((r) => {
        const rEmail = String(r.get("Email") || r.get("Customer_Email") || "")
          .trim()
          .toLowerCase();
        const rCustId = String(r.get("Customer_ID") || "").trim();
        const rPhone = String(r.get("Phone") || r.get("Customer_Phone") || "")
          .replace(/\s+/g, "");
        return (
          (rCustId && rCustId === customerData.customerId) ||
          (rEmail && rEmail === emailLower) ||
          (phoneClean && rPhone && rPhone === phoneClean)
        );
      })
      .map((r, idx) => ({
        id: String(r.get("Payment_ID") || r.get("Order_ID") || `ORD-${idx + 1}`),
        itemName: String(
          r.get("Item_Name") || r.get("Product_Name") || r.get("Description") || "Order"
        ),
        type: String(r.get("Type") || r.get("Order_Type") || "Digital"),
        amount: Number(r.get("Amount") || r.get("Total") || 0),
        status: String(r.get("Status") || "Pending"),
        receiptUrl: String(r.get("Receipt_URL") || r.get("Proof_URL") || ""),
        downloadUrl: String(r.get("Download_URL") || r.get("File_URL") || ""),
        date: String(r.get("Date") || r.get("Created_At") || ""),
        notes: String(r.get("Notes") || ""),
      }))
      .reverse();
  } catch {
    orders = [];
  }

  // 3. Courses (Web_Courses_TBL) & Student Enrollments (Training_TBL)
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
        courseId: String(r.get("Course_ID") || ""),
        titleAm: String(r.get("Title_Am") || ""),
        titleEn: String(r.get("Title_En") || ""),
        descriptionAm: String(r.get("Description_Am") || ""),
        descriptionEn: String(r.get("Description_En") || ""),
        icon: String(r.get("Icon") || "🎓"),
        durationAm: String(r.get("Duration_Am") || ""),
        durationEn: String(r.get("Duration_En") || ""),
        levelAm: String(r.get("Level_Am") || ""),
        levelEn: String(r.get("Level_En") || ""),
        fee: Number(r.get("Fee") || 0),
        youtubePlaylistId: String(r.get("YouTube_Playlist_ID") || ""),
      }));
  } catch {
    courses = [];
  }

  let enrollments: any[] = [];
  try {
    const trainSheet = await getSheet(SHEETS.TRAINING);
    const rows = await trainSheet.getRows();
    enrollments = rows
      .filter((r) => {
        const rEmail = String(r.get("Email") || "").trim().toLowerCase();
        const rPhone = String(r.get("Phone") || "").replace(/\s+/g, "");
        return (
          (rEmail && rEmail === emailLower) ||
          (phoneClean && rPhone && rPhone === phoneClean)
        );
      })
      .map((r, idx) => ({
        id: String(r.get("Training_ID") || `TRN-${idx + 1}`),
        courseName: String(r.get("Course_Name") || r.get("Course") || ""),
        status: String(r.get("Status") || "Enrolled"),
        schedule: String(r.get("Schedule") || r.get("Batch") || ""),
        paymentStatus: String(r.get("Payment_Status") || "Pending"),
        notes: String(r.get("Notes") || ""),
      }));
  } catch {
    enrollments = [];
  }

  // 4. Announcements / Notifications (Announcements_TBL)
  let announcements: any[] = [];
  try {
    const annSheet = await getSheet(SHEETS.ANNOUNCEMENTS);
    const rows = await annSheet.getRows();
    announcements = rows
      .map((r, idx) => ({
        id: String(r.get("ID") || `ANN-${idx + 1}`),
        title: String(r.get("Title") || r.get("Subject") || "ማሳወቂያ / Notice"),
        message: String(r.get("Message") || r.get("Content") || ""),
        date: String(r.get("Date") || r.get("Created_At") || ""),
        target: String(r.get("Target") || "All"),
      }))
      .filter((a) => a.message)
      .reverse()
      .slice(0, 15);
  } catch {
    announcements = [];
  }

  return (
    <LanguageProvider>
      <PublicNav />
      <ClientDashboardClient
        customer={customerData}
        orders={orders}
        courses={courses}
        enrollments={enrollments}
        announcements={announcements}
      />
      <PublicFooter />
    </LanguageProvider>
  );
}
