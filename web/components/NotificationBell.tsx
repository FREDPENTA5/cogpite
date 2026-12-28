"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { api, type Notification } from "@/lib/api";

export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const unread = notifications.filter((n) => !n.read).length;

  const fetchNotifications = () => {
    api.listNotifications().then(setNotifications).catch(() => {});
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60_000);

    const token = document.cookie.match(/session_token=([^;]+)/)?.[1];
    if (token) {
      const ws = new WebSocket(
        `${process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8000"}/ws/notifications?token=${token}`
      );
      ws.onmessage = () => fetchNotifications();
      wsRef.current = ws;
    }

    return () => {
      clearInterval(interval);
      wsRef.current?.close();
    };
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape" && open) {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const handleClick = async (n: Notification) => {
    await api.markNotificationRead(n.id);
    setNotifications((prev) => prev.map((x) => x.id === n.id ? { ...x, read: true } : x));
    setOpen(false);
    if (n.rfpId) router.push(`/dashboard/tender?id=${encodeURIComponent(n.rfpId)}`);
  };

  const handleMarkAll = async () => {
    await api.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative flex h-9 w-9 items-center justify-center rounded-control text-ink hover:bg-fill"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
      >
        <Bell size={18} strokeWidth={1.75} />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-urgent px-1 text-meta font-medium text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="animate-panel-in absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-48px))] overflow-hidden rounded-panel bg-white text-ink shadow-pop">
          <div className="flex items-center justify-between px-5 py-4">
            <span className="text-title font-semibold">Notifications</span>
            {unread > 0 && (
              <button type="button" onClick={handleMarkAll} className="text-small font-normal underline underline-offset-4">Mark all read</button>
            )}
          </div>
          <div className="max-h-[60dvh] overflow-y-auto px-2 pb-2">
            {notifications.length === 0 ? (
              <p className="px-3 pb-4 text-body text-muted">Nothing yet. Set up an alert and new matches show here.</p>
            ) : (
              notifications.slice(0, 20).map((n) => (
                <button key={n.id} type="button" onClick={() => handleClick(n)} className="flex w-full items-start gap-3 rounded-control p-3 text-left hover:bg-fill">
                  <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${n.read ? "bg-fill" : "bg-urgent"}`} aria-hidden />
                  <span className="min-w-0">
                    <span className="block text-body font-normal leading-snug">{n.title}</span>
                    {n.body && <span className="mt-0.5 line-clamp-2 text-small text-muted">{n.body}</span>}
                    <span className="mt-1 block text-small text-muted">{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}</span>
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
