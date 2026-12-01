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
        customerId: String(found.get("Customer_ID") || session.customerId),
        fullName: String(found.get("Full_Name") || session.fullName),
        email: String(found.get("Email") || session.email),
        phone: String(found.get("Phone") || ""),
        address: String(found.get("Address") || ""),
        city: String(found.get("City") || ""),
        avatarUrl: String(found.get("Avatar_URL") || ""),
        about: String(found.get("About") || ""),
        status: String(found.get("Status") || "Active"),
      };
    }
  } catch {
    /* fallback */
  }

  const emailLower = customerData.email.toLowerCase();
  const phoneClean = customerData.phone.replace(/\s+/g, "");

  // 1. Digital Orders from Digital_Orders_TBL (with Download_Token, Status, Notes)
  let digitalOrders: any[] = [];
  try {
    const digOrderSheet = await getSheet("Digital_Orders_TBL");
    const rows = await digOrderSheet.getRows();
    digitalOrders = rows
      .filter((r) => {
        const rEmail = String(r.get("Customer_Email") || "")
          .trim()
          .toLowerCase();
        const rPhone = String(r.get("Customer_Phone") || "").replace(
          /\s+/g,
          ""
        );
        return (
          (emailLower && rEmail === emailLower) ||
          (phoneClean && rPhone && rPhone === phoneClean)
        );
      })
      .map((r, idx) => {
        const statusRaw = String(r.get("Status") || "pending").trim();
        const statusLower = statusRaw.toLowerCase();
        const token = String(r.get("Download_Token") || "").trim();
        const downloadCount = Number(r.get("Download_Count") || 0);
        const downloadLimit = Number(r.get("Download_Limit") || 0);
        const canDownload =
          statusLower === "approved" &&
          Boolean(token) &&
          (downloadLimit <= 0 || downloadCount < downloadLimit);

        return {
          id: String(r.get("Order_ID") || `DIG-ORD-${idx + 1}`),
          productId: String(r.get("Product_ID") || ""),
          itemName: String(r.get("Product_Title") || "Digital Product"),
          type: "Digital",
          amount: Number(r.get("Payment_Amount") || r.get("Price") || 0),
          paymentMethod: String(r.get("Payment_Method") || ""),
          paymentReference: String(r.get("Payment_Reference") || ""),
          status: statusRaw,
          statusLower,
          downloadToken: token,
          downloadUrl: canDownload
            ? `/api/digital-orders/download?token=${encodeURIComponent(token)}`
            : "",
          downloadCount,
          downloadLimit,
          date: String(r.get("Created_At") || r.get("Approved_At") || ""),
          notes: String(r.get("Notes") || ""),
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
        const rPhone = String(
          r.get("Phone") || r.get("Customer_Phone") || ""
        ).replace(/\s+/g, "");
        return (
          (rCustId && rCustId === customerData.customerId) ||
          (rEmail && rEmail === emailLower) ||
          (phoneClean && rPhone && rPhone === phoneClean)
        );
      })
      .map((r, idx) => {
        const statusRaw = String(r.get("Status") || "Pending").trim();
        return {
          id: String(
            r.get("Payment_ID") || r.get("Order_ID") || `ORD-${idx + 1}`
          ),
          itemName: String(
            r.get("Item_Name") ||
              r.get("Product_Name") ||
              r.get("Description") ||
              "Order"
          ),
          type: String(r.get("Type") || r.get("Order_Type") || "Order"),
          amount: Number(r.get("Amount") || r.get("Total") || 0),
          status: statusRaw,
          statusLower: statusRaw.toLowerCase(),
          receiptUrl: String(
            r.get("Receipt_URL") || r.get("Proof_URL") || ""
          ),
          downloadUrl: String(
            r.get("Download_URL") || r.get("File_URL") || ""
          ),
          date: String(r.get("Date") || r.get("Created_At") || ""),
          notes: String(r.get("Notes") || ""),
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

  // 4. Enrollments / Course Registrations from SHEETS.TRAINING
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
        feePaid: Number(
          r.get("Fee_Paid") ||
            r.get("Paid_Amount") ||
            r.get("Amount_Paid") ||
            r.get("Amount") ||
            0
        ),
        paymentStatus: String(r.get("Payment_Status") || "Pending"),
        date: String(r.get("Date") || r.get("Created_At") || ""),
        notes: String(r.get("Notes") || ""),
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
