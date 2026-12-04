// src/lib/notifications.ts
// ═══════════════════════════════════════════════════════════════
// 🔔 NOTIFICATION SYSTEM
// Google Sheets-based (no Prisma needed)
// ═══════════════════════════════════════════════════════════════
import { getSheet, getDoc, invalidateSheetCache } from "@/lib/google-sheets";

export const NOTIFICATIONS_SHEET = "Course_Notifications_TBL";

export type NotificationType =
  | "system"        // የሲስተም አጠቃላይ ማሳሰቢያ
  | "enrollment"    // ምዝገባ ማረጋገጫ
  | "payment"       // ክፍያ ሁኔታ
  | "digital_order" // ዲጂታል ፕሮዳክት ክፍያ
  | "course"        // ኮርስ ማሳሰቢያ
  | "certificate"   // ሰርትፊኬት
  | "instructor"    // አሰልጣኝነት ማጽደቅ
  | "withdrawal";   // የገቢ ማውጣት ጥያቄ

export type TargetRole = "client" | "instructor" | "admin" | "all";

export interface AppNotification {
  id: string;
  recipientEmail: string;
  type: NotificationType;
  title: string;
  titleEn: string;
  message: string;
  messageEn: string;
  link?: string;
  isRead: boolean;
  targetRole: TargetRole;
  createdAt: string;
}

// ✅ Sheet መኖሩን አረጋግጥ
export async function ensureNotificationsSheet() {
  try {
    return await getSheet(NOTIFICATIONS_SHEET);
  } catch {
    const doc = await getDoc();
    const sheet = await doc.addSheet({
      title: NOTIFICATIONS_SHEET,
      headerValues: [
        "Notification_ID",
        "Recipient_Email",
        "Type",
        "Title_Am",
        "Title_En",
        "Message_Am",
        "Message_En",
        "Link",
        "Is_Read",
        "Target_Role",
        "Created_At",
      ],
    });
    invalidateSheetCache();
    return sheet;
  }
}

// ✅ አዲስ ማሳወቂያ መፍጠር
export async function createNotification(params: {
  recipientEmail: string;
  type: NotificationType;
  title: string;
  titleEn?: string;
  message: string;
  messageEn?: string;
  link?: string;
  targetRole?: TargetRole;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  try {
    const sheet = await ensureNotificationsSheet();
    const id = `NOTIF-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    await sheet.addRow({
      Notification_ID: id,
      Recipient_Email: (params.recipientEmail || "").toLowerCase().trim(),
      Type: params.type,
      Title_Am: params.title,
      Title_En: params.titleEn || params.title,
      Message_Am: params.message,
      Message_En: params.messageEn || params.message,
      Link: params.link || "",
      Is_Read: "FALSE",
      Target_Role: params.targetRole || "client",
      Created_At: new Date().toISOString(),
    });
    invalidateSheetCache(NOTIFICATIONS_SHEET);
    return { ok: true, id };
  } catch (e: any) {
    console.error("createNotification error:", e.message);
    return { ok: false, error: e.message };
  }
}

// ✅ የአንድ ተጠቃሚ ማሳወቂያዎችን ማግኘት
export async function getUserNotifications(
  email: string,
  limit = 20
): Promise<AppNotification[]> {
  try {
    if (!email) return [];
    const sheet = await ensureNotificationsSheet();
    const rows = await sheet.getRows();
    const target = email.toLowerCase().trim();

    return rows
      .map((r) => {
        const o = r.toObject() as any;
        return {
          id: String(o.Notification_ID || ""),
          recipientEmail: String(o.Recipient_Email || "").toLowerCase().trim(),
          type: String(o.Type || "system") as NotificationType,
          title: String(o.Title_Am || ""),
          titleEn: String(o.Title_En || ""),
          message: String(o.Message_Am || ""),
          messageEn: String(o.Message_En || ""),
          link: String(o.Link || ""),
          isRead: String(o.Is_Read || "").toUpperCase() === "TRUE",
          targetRole: String(o.Target_Role || "client") as TargetRole,
          createdAt: String(o.Created_At || ""),
        };
      })
      .filter(
        (n) =>
          n.id &&
          (n.recipientEmail === target ||
            n.recipientEmail === "all" ||
            n.recipientEmail === "*")
      )
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, limit);
  } catch (e: any) {
    console.error("getUserNotifications error:", e.message);
    return [];
  }
}

// ✅ ማሳወቂያን "አንብቤዋለሁ" ማድረግ
export async function markNotificationRead(
  notificationId: string
): Promise<{ ok: boolean }> {
  try {
    const sheet = await ensureNotificationsSheet();
    const rows = await sheet.getRows();
    for (const r of rows) {
      if (String(r.get("Notification_ID") || "") === notificationId) {
        r.set("Is_Read", "TRUE");
        await r.save();
        invalidateSheetCache(NOTIFICATIONS_SHEET);
        return { ok: true };
      }
    }
    return { ok: false };
  } catch {
    return { ok: false };
  }
}

// ✅ ሁሉንም እንደተነበበ ምልክት አድርግ
export async function markAllRead(email: string): Promise<{ ok: boolean }> {
  try {
    const sheet = await ensureNotificationsSheet();
    const rows = await sheet.getRows();
    const target = email.toLowerCase().trim();
    for (const r of rows) {
      const re = String(r.get("Recipient_Email") || "").toLowerCase().trim();
      if (re === target && String(r.get("Is_Read") || "").toUpperCase() !== "TRUE") {
        r.set("Is_Read", "TRUE");
        await r.save();
      }
    }
    invalidateSheetCache(NOTIFICATIONS_SHEET);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

// ═══════════════════════════════════════════════════════════════
// 🎯 አውቶማቲክ ማሳወቂያ አጋዥዎች (ለሌሎች APIዎች የሚጠሩ)
// ═══════════════════════════════════════════════════════════════

// ✅ ዲጂታል ፕሮዳክት ክፍያ ሲፈጸም
export async function notifyDigitalOrder(params: {
  buyerEmail: string;
  orderId: string;
  productTitle: string;
  status: "pending" | "approved" | "rejected" | "paid";
  amount?: number;
}) {
  const link = "/client/dashboard?tab=digital";
  const map: Record<string, { am: string; en: string; body: string; bodyEn: string }> = {
    pending: {
      am: "⏳ የዲጂታል ግዢ በመጠባበቅ ላይ",
      en: "⏳ Digital order pending",
      body: `የ"${params.productTitle}" ግዢዎ ተቀብሏል። ክፍያው ሲረጋገጥ ፋይሉ ይከፈትልዎታል። ኦርደር #${params.orderId}`,
      bodyEn: `Your order for "${params.productTitle}" was received. File will unlock after payment confirmation. Order #${params.orderId}`,
    },
    approved: {
      am: "✅ የዲጂታል ግዢ ጸድቋል",
      en: "✅ Digital order approved",
      body: `የ"${params.productTitle}" ግዢዎ ጸድቋል! አሁን ማውረድ ይችላሉ። ኦርደር #${params.orderId}`,
      bodyEn: `Your order for "${params.productTitle}" is approved! You can download now. Order #${params.orderId}`,
    },
    rejected: {
      am: "❌ የዲጂታል ግዢ ተመልሷል",
      en: "❌ Digital order rejected",
      body: `የ"${params.productTitle}" ግዢዎ አልጸደቀም። እባክዎ ድጋፍን ያግኙ። ኦርደር #${params.orderId}`,
      bodyEn: `Your order for "${params.productTitle}" was not approved. Please contact support. Order #${params.orderId}`,
    },
    paid: {
      am: "💰 ክፍያ ተረጋግጧል",
      en: "💰 Payment confirmed",
      body: `የ"${params.productTitle}" ክፍያ ተረጋግጧል። አሁን ፋይሉን ማውረድ ይችላሉ። ኦርደር #${params.orderId}`,
      bodyEn: `Payment for "${params.productTitle}" is confirmed. You can now download the file. Order #${params.orderId}`,
    },
  };
  const m = map[params.status] || map.pending;
  return createNotification({
    recipientEmail: params.buyerEmail,
    type: "digital_order",
    title: m.am,
    titleEn: m.en,
    message: m.body,
    messageEn: m.bodyEn,
    link,
    targetRole: "client",
  });
}

// ✅ አዲስ ምዝገባ ሲፈጸም
export async function notifyEnrollment(params: {
  studentEmail: string;
  courseTitle: string;
  enrollmentId: string;
  status: "pending" | "approved";
}) {
  const isApproved = params.status === "approved";
  return createNotification({
    recipientEmail: params.studentEmail,
    type: "enrollment",
    title: isApproved ? "✅ ምዝገባ ጸድቋል" : "📩 ምዝገባ ተቀብለናል",
    titleEn: isApproved ? "✅ Enrollment approved" : "📩 Enrollment received",
    message: isApproved
      ? `በ"${params.courseTitle}" የተደረገው ምዝገባዎ ጸድቋል! በዳሽቦርድዎ ይመልከቱ።`
      : `በ"${params.courseTitle}" የተደረገው ምዝገባዎ ተቀብለናል። ክፍያ ሲረጋገጥ ይፈቀዳል።`,
    messageEn: isApproved
      ? `Your enrollment for "${params.courseTitle}" is approved! Check your dashboard.`
      : `Your enrollment for "${params.courseTitle}" was received. It will be approved after payment confirmation.`,
    link: "/client/dashboard?tab=training",
    targetRole: "client",
  });
}

// ✅ አሰልጣኝነት ሲጸድቅ
export async function notifyInstructorApproved(params: {
  instructorEmail: string;
  instructorName: string;
}) {
  return createNotification({
    recipientEmail: params.instructorEmail,
    type: "instructor",
    title: "🎉 እንኳን ደስ አለዎት! አሰልጣኝነትዎ ጸድቋል",
    titleEn: "🎉 Congratulations! You are now an instructor",
    message: `አሰልጣኝነትዎ ጸድቋል። አሁን የአሰልጣኝ ክፍልዎን በዳሽቦርድዎ ላይ ማግኘት ይችላሉ።`,
    messageEn: `Your instructor account has been approved. You can now access the Instructor workspace on your dashboard.`,
    link: "/client/dashboard?tab=instructor",
    targetRole: "instructor",
  });
}

// ✅ የኮርስ ማሳሰቢያ (ከአድሚን ለተማሪ)
export async function notifyCourseMessage(params: {
  studentEmail: string;
  courseTitle: string;
  message: string;
  instructorName?: string;
}) {
  return createNotification({
    recipientEmail: params.studentEmail,
    type: "course",
    title: `📚 ${params.courseTitle}`,
    titleEn: `📚 ${params.courseTitle}`,
    message: params.message,
    messageEn: params.message,
    link: "/client/dashboard?tab=messages",
    targetRole: "client",
  });
}

// ✅ የአሰልጣኝ ገቢ ማውጣት ማሳወቂያ
export async function notifyWithdrawalRequest(params: {
  instructorEmail: string;
  amount: number;
  status: "pending" | "approved" | "rejected";
}) {
  const map = {
    pending: {
      title: "💸 የገቢ ማውጣት ጥያቄ ተቀብለናል",
      titleEn: "💸 Withdrawal request received",
      message: `የ ${params.amount.toLocaleString()} ETB ማውጣት ጥያቄዎ ተቀብለናል። በቅርቡ ይከፈላል።`,
      messageEn: `Your withdrawal request of ${params.amount.toLocaleString()} ETB has been received. It will be processed soon.`,
    },
    approved: {
      title: "✅ የገቢ ማውጣት ጸድቋል",
      titleEn: "✅ Withdrawal approved",
      message: `የ ${params.amount.toLocaleString()} ETB ማውጣት ጥያቄዎ ጸድቋል! ገንዘቡ ወደ አካውንትዎ ተልኳል።`,
      messageEn: `Your withdrawal request of ${params.amount.toLocaleString()} ETB has been approved! The funds have been sent to your account.`,
    },
    rejected: {
      title: "❌ የገቢ ማውጣት ተመልሷል",
      titleEn: "❌ Withdrawal rejected",
      message: `የ ${params.amount.toLocaleString()} ETB ማውጣት ጥያቄዎ አልጸደቀም። እባክዎ ድጋፍን ያግኙ።`,
      messageEn: `Your withdrawal request of ${params.amount.toLocaleString()} ETB was not approved. Please contact support.`,
    },
  };
  const m = map[params.status];
  return createNotification({
    recipientEmail: params.instructorEmail,
    type: "withdrawal",
    title: m.title,
    titleEn: m.titleEn,
    message: m.message,
    messageEn: m.messageEn,
    link: "/client/dashboard?tab=instructor",
    targetRole: "instructor",
  });
}
