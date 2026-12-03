// src/components/public/NotificationBell.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLanguage } from "./LanguageProvider";

interface AppNotification {
  id: string;
  title: string;
  titleEn: string;
  message: string;
  messageEn: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
  type: string;
}

export default function NotificationBell() {
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const ref = useRef<HTMLDivElement>(null);

  async function load() {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
      setUnreadCount(Number(data.unreadCount || 0));
    } catch {
      /* skip */
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 60_000); // በየደቂቃው refresh
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  async function markRead(id: string) {
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_read", id }),
    });
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  }

  async function markAllRead() {
    const email = notifications[0]?.id ? "" : "";
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_all_read", email }),
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  }

  if (loading) return null;

  const typeIcon = (t: string) => {
    if (t === "digital_order") return "💎";
    if (t === "enrollment") return "🎓";
    if (t === "payment") return "💰";
    if (t === "certificate") return "🏆";
    if (t === "instructor") return "👨‍🏫";
    if (t === "course") return "📚";
    return "🔔";
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((s) => !s)}
        className="relative p-2 rounded-lg hover:bg-slate-100 transition"
        aria-label="Notifications"
      >
        <span className="text-xl">🔔</span>
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[340px] sm:w-[380px] bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <p className="font-bold text-slate-900 text-sm">
              {lang === "am" ? "🔔 ማሳወቂያዎች" : "🔔 Notifications"}
              {unreadCount > 0 && (
                <span className="ml-1 text-xs text-rose-500">({unreadCount})</span>
              )}
            </p>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-[11px] font-bold text-sky-600 hover:underline"
              >
                {lang === "am" ? "ሁሉንም አንብብ" : "Mark all read"}
              </button>
            )}
          </div>

          <div className="max-h-[400px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                <p className="text-3xl mb-2">🔕</p>
                {lang === "am" ? "አዲስ ማሳወቂያ የለም" : "No notifications"}
              </div>
            ) : (
              notifications.map((n) => {
                const title = lang === "am" ? n.title : n.titleEn || n.title;
                const body = lang === "am" ? n.message : n.messageEn || n.message;
                return (
                  <Link
                    key={n.id}
                    href={n.link || "/client/dashboard"}
                    onClick={() => {
                      if (!n.isRead) markRead(n.id);
                      setOpen(false);
                    }}
                    className={`block px-4 py-3 border-b border-slate-50 hover:bg-sky-50/50 transition ${
                      !n.isRead ? "bg-sky-50/40" : ""
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="text-lg shrink-0">{typeIcon(n.type)}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {title}
                          {!n.isRead && (
                            <span className="inline-block ml-1 w-1.5 h-1.5 rounded-full bg-rose-500" />
                          )}
                        </p>
                        <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">
                          {body}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-1">
                          {n.createdAt?.slice(0, 16).replace("T", " ")}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
