// src/app/admin/AdminShell.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { toDriveImageUrl as formatDriveUrl } from "@/lib/drive-url";
import ProfilePhotoModal from "@/components/admin/ProfilePhotoModal";

interface NavBadges {
  digitalOrders: number;
  announcements: number;
  clients: number;
  courseEnrollments: number;
}

const NAV = [
  { href: "/admin/dashboard", label: "Dashboard", icon: "📊", roles: ["owner", "manager", "employee", "staff"] },
  { href: "/admin/inventory", label: "Inventory", icon: "📦", roles: ["owner", "manager", "employee", "staff"] },
  { href: "/admin/sales", label: "Sales / POS", icon: "🧾", roles: ["owner", "manager", "employee", "staff"] },
  { href: "/admin/customers", label: "Customers", icon: "🧑", roles: ["owner", "manager", "employee", "staff"] },
  { href: "/admin/clients", label: "Clients", icon: "👥", roles: ["owner", "manager"], badgeKey: "clients" as const },
  { href: "/admin/suppliers", label: "Suppliers", icon: "🏭", roles: ["owner", "manager"] },
  { href: "/admin/expenses", label: "Expenses", icon: "📉", roles: ["owner", "manager"] },
  { href: "/admin/income", label: "Income", icon: "💰", roles: ["owner", "manager"] },
  { href: "/admin/profit-sharing", label: "Profit Report", icon: "💵", roles: ["owner", "manager"] },
  { href: "/admin/reports", label: "Reports", icon: "📈", roles: ["owner", "manager"] },
  { href: "/admin/export", label: "Export Center", icon: "📤", roles: ["owner", "manager"] },
  { href: "/admin/documents", label: "Document Vault", icon: "📁", roles: ["owner", "manager"] },
  { href: "/admin/digital-products", label: "Digital Products", icon: "💎", roles: ["owner", "manager"] },
  { href: "/admin/digital-orders", label: "Digital Orders", icon: "🛒", roles: ["owner", "manager"], badgeKey: "digitalOrders" as const },
  { href: "/admin/courses", label: "Courses & Training", icon: "🎓", roles: ["owner", "manager", "instructor"], badgeKey: "courseEnrollments" as const },
  { href: "/admin/instructors", label: "Instructors", icon: "👨‍🏫", roles: ["owner", "manager"] },
  { href: "/admin/withdrawals", label: "Withdrawals", icon: "💸", roles: ["owner", "manager"] },
  { href: "/admin/announcements", label: "Announcements", icon: "📢", roles: ["owner", "manager", "employee", "staff"], badgeKey: "announcements" as const },
  { href: "/admin/staff", label: "Staff & Badges", icon: "🏅", roles: ["owner", "manager"] },
];

export default function AdminShell({
  children,
  user,
  role,
}: {
  children: React.ReactNode;
  user: {
    name?: string | null;
    image?: string | null;
    phone?: string | null;
  };
  role: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [badges, setBadges] = useState<NavBadges>({
    digitalOrders: 0,
    announcements: 0,
    clients: 0,
    courseEnrollments: 0,
  });

  useEffect(() => {
    let active = true;

    async function loadBadges() {
      try {
        const res = await fetch("/api/admin/nav-badges", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (active) {
          setBadges({
            digitalOrders: Number(data.digitalOrders || 0),
            announcements: Number(data.announcements || 0),
            clients: Number(data.clients || 0),
            courseEnrollments: Number(data.courseEnrollments || 0),
          });
        }
      } catch {
        /* ignore */
      }
    }

    loadBadges();
    const timer = setInterval(loadBadges, 30_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [pathname]);

  const initials = (user.name || "U")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {open && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden no-print"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-200 flex flex-col transform transition-transform lg:translate-x-0 lg:static lg:z-auto no-print ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="px-5 py-6 border-b border-white/10 flex items-center justify-between">
          <div>
            <p className="text-lg font-bold text-white">Click Computer</p>
            <p className="text-xs text-slate-400">Enterprise Console</p>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white p-1"
          >
            ✕
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV.filter((n) => n.roles.includes(role.toLowerCase())).map((n) => {
            const active = pathname?.startsWith(n.href);
            const badgeCount = n.badgeKey ? badges[n.badgeKey] : 0;

            return (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  active
                    ? "bg-orange-500 text-white"
                    : "hover:bg-white/10 text-slate-200"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="text-base">{n.icon}</span>
                  <span className="truncate">{n.label}</span>
                </span>

                {badgeCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums shrink-0 ${
                      active
                        ? "bg-white text-orange-600"
                        : "bg-orange-500 text-white"
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="px-3 py-4 border-t border-white/10 space-y-1">
          <Link
            href="/admin/settings"
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
              pathname?.startsWith("/admin/settings")
                ? "bg-orange-500 text-white"
                : "hover:bg-white/10 text-slate-200"
            }`}
          >
            <span className="text-base">⚙️</span> Settings
          </Link>
          <div className="flex items-center gap-3 px-3 py-2 pt-3">
            <button
              onClick={() => setShowProfileModal(true)}
              className="w-9 h-9 rounded-full bg-orange-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 hover:ring-2 hover:ring-orange-300 transition overflow-hidden"
              title="Edit Profile"
            >
              {user.image ? (
                <img
                  src={formatDriveUrl(user.image)}
                  alt={user.name || "User"}
                  className="w-9 h-9 rounded-full object-cover"
                  onError={(e) =>
                    ((e.target as HTMLImageElement).src = "/placeholder.svg")
                  }
                />
              ) : (
                initials
              )}
            </button>
            <div className="flex-1 min-w-0">
              <p className="text-white font-semibold text-sm truncate">
                {user.name || "User"}
              </p>
              <p className="text-slate-400 text-xs capitalize">{role}</p>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="text-red-400 hover:text-red-300 p-1.5 rounded-lg hover:bg-white/5 transition"
              title="Sign Out"
            >
              🚪
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-25 no-print">
          <button
            onClick={() => setOpen(true)}
            className="p-2 -ml-2 text-slate-700 hover:bg-slate-100 rounded-lg"
          >
            ☰
          </button>
          <p className="font-bold text-slate-900">Click Computer</p>
          <button
            onClick={() => setShowProfileModal(true)}
            className="w-9 h-9 rounded-full bg-orange-500 flex items-center justify-center text-white font-bold text-sm overflow-hidden hover:ring-2 hover:ring-orange-300 transition"
            title="Edit Profile"
          >
            {user.image ? (
              <img
                src={formatDriveUrl(user.image)}
                alt={user.name || "User"}
                className="w-9 h-9 rounded-full object-cover"
                onError={(e) =>
                  ((e.target as HTMLImageElement).src = "/placeholder.svg")
                }
              />
            ) : (
              initials
            )}
          </button>
        </header>

        <main className="flex-1 min-w-0">{children}</main>

        {showProfileModal && (
          <ProfilePhotoModal
            currentName={user.name || ""}
            currentPhoto={user.image || ""}
            currentPhone={user.phone || ""}
            onClose={() => setShowProfileModal(false)}
          />
        )}
      </div>
    </div>
  );
}
