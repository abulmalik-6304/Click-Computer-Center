// src/app/client/dashboard/page.tsx
import { redirect } from "next/navigation";
import { getServerClientSession } from "@/lib/client-auth";
import { getSheet } from "@/lib/google-sheets";
import { LanguageProvider } from "@/components/public/LanguageProvider";
import PublicNav from "@/components/public/PublicNav";
import PublicFooter from "@/components/public/PublicFooter";
import ClientDashboardClient from "./ClientDashboardClient";

export const dynamic = "force-dynamic";

export default async function ClientDashboardPage() {
  const session = await getServerClientSession();
  if (!session) {
    redirect("/client/login");
  }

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
    const custSheet = await getSheet("Web_Customers_TBL");
    if (custSheet) {
      const rows = await custSheet.getRows();
      const found = rows.find(
        (r) =>
          String(r.get("Customer_ID") || "").trim() === session.customerId ||
          String(r.get("Email") || "").trim().toLowerCase() === session.email.toLowerCase()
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
    }
  } catch {
    /* fallback to session */
  }

  let courses: any[] = [];
  try {
    const courseSheet = await getSheet("Web_Courses_TBL");
    if (courseSheet) {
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
          gradient: String(r.get("Gradient") || "from-sky-600 to-blue-700"),
          highlightsAm: String(r.get("Highlights_Am") || ""),
          highlightsEn: String(r.get("Highlights_En") || ""),
          status: String(r.get("Status") || "Active"),
        }));
    }
  } catch {
    courses = [];
  }

  return (
    <LanguageProvider>
      <PublicNav />
      <ClientDashboardClient customer={customerData} courses={courses} />
      <PublicFooter />
    </LanguageProvider>
  );
}
