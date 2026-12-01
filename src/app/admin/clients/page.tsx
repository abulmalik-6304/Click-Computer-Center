// src/app/admin/clients/page.tsx
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import ClientActivityAdminCard from "@/components/admin/ClientActivityAdminCard";

export const dynamic = "force-dynamic";

export default async function AdminClientsPage() {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect("/login");
  }

  const role = normalizeRole((session.user as any)?.role);
  if (role !== "owner" && role !== "manager") {
    redirect("/admin/dashboard");
  }

  return (
    <div className="p-4 sm:p-6 lg:p-10">
      <ClientActivityAdminCard />
    </div>
  );
}
