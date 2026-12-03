// src/app/api/notifications/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  getUserNotifications,
  markNotificationRead,
  markAllRead,
  createNotification,
} from "@/lib/notifications";

export const dynamic = "force-dynamic";

// ✅ GET — የአሁኑ ተጠቃሚ ማሳወቂያዎች
export async function GET(req: NextRequest) {
  try {
    // 1. የ NextAuth session (admin/instructor)
    const session = await getServerSession(authOptions);
    let email = session?.user?.email || "";

    // 2. የ client cookie session (ደንበኛ)
    if (!email) {
      const cookieEmail = req.cookies.get("client_email")?.value || "";
      const clientAuth = req.cookies.get("client_auth")?.value || "";
      if (clientAuth && cookieEmail) email = cookieEmail;
    }

    // 3. Query param fallback (ለ admin panel)
    if (!email) {
      email = req.nextUrl.searchParams.get("email") || "";
    }

    if (!email) {
      return NextResponse.json({ notifications: [], unreadCount: 0 });
    }

    const notifications = await getUserNotifications(email, 30);
    const unreadCount = notifications.filter((n) => !n.isRead).length;

    return NextResponse.json({ notifications, unreadCount });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message, notifications: [], unreadCount: 0 },
      { status: 500 }
    );
  }
}

// ✅ POST — ማሳወቂያ ፍጠር (admin only) ወይም mark_read
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // ✅ mark_read
    if (body.action === "mark_read" && body.id) {
      await markNotificationRead(String(body.id));
      return NextResponse.json({ ok: true });
    }

    // ✅ mark_all_read
    if (body.action === "mark_all_read" && body.email) {
      await markAllRead(String(body.email));
      return NextResponse.json({ ok: true });
    }

    // ✅ create (admin sends to a student)
    const session = await getServerSession(authOptions);
    const role = String((session?.user as any)?.role || "").toLowerCase();
    if (role !== "owner" && role !== "manager") {
      return NextResponse.json({ error: "Admin only" }, { status: 403 });
    }

    if (!body.recipientEmail || !body.title || !body.message) {
      return NextResponse.json(
        { error: "recipientEmail, title, message required" },
        { status: 400 }
      );
    }

    const result = await createNotification({
      recipientEmail: String(body.recipientEmail),
      type: body.type || "system",
      title: String(body.title),
      titleEn: body.titleEn ? String(body.titleEn) : undefined,
      message: String(body.message),
      messageEn: body.messageEn ? String(body.messageEn) : undefined,
      link: body.link ? String(body.link) : undefined,
      targetRole: body.targetRole || "client",
    });

    return NextResponse.json(result);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
