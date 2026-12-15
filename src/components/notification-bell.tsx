"use client";

import { useEffect, useState, useRef } from "react";
import { Bell, Check } from "lucide-react";
import Link from "next/link";

type Notification = { id: string; type: string; title: string; body: string | null; link: string | null; read: boolean; createdAt: string };

function timeAgo(date: string) {
  const s = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  async function load() {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      const data = await res.json();
      setItems(data.notifications || []);
      setUnread(data.unreadCount || 0);
    } catch {}
  }

  useEffect(() => {
    load();
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  async function markAllRead() {
    await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ markAllRead: true }) }).catch(() => {});
    load();
  }

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} aria-label="Notifications" className="relative w-9 h-9 rounded-lg hover:bg-foreground/[0.06] transition-colors flex items-center justify-center text-muted hover:text-foreground">
        <Bell className="w-[18px] h-[18px]" />
        {unread > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-emerald-600 text-white text-[10px] font-semibold flex items-center justify-center">{unread > 9 ? "9+" : unread}</span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-[22rem] max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-background shadow-xl overflow-hidden z-50">
          <div className="flex items-center justify-between px-4 h-12 border-b border-border">
            <h3 className="text-[14px] font-semibold !tracking-normal !text-[14px]">Notifications</h3>
            {unread > 0 && (
              <button onClick={markAllRead} className="text-[12px] font-medium text-emerald-600 hover:text-emerald-700 flex items-center gap-1">
                <Check className="w-3 h-3" /> Mark all read
              </button>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 ? (
              <div className="py-12 text-center text-[13px] text-muted">
                <Bell className="w-6 h-6 mx-auto mb-2 opacity-40" />
                You&apos;re all caught up
              </div>
            ) : (
              items.map((n) => {
                const body = (
                  <>
                    <span className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${n.read ? "bg-transparent" : "bg-emerald-600"}`} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium truncate">{n.title}</p>
                      {n.body && <p className="text-[12px] text-muted truncate mt-0.5">{n.body}</p>}
                      <p className="text-[11px] text-muted mt-1">{timeAgo(n.createdAt)}</p>
                    </div>
                  </>
                );
                const cls = `flex gap-3 px-4 py-3 border-b border-border/60 last:border-0 hover:bg-foreground/[0.04] transition-colors ${n.read ? "" : "bg-emerald-600/[0.04]"}`;
                return n.link ? (
                  <Link key={n.id} href={n.link} onClick={() => setOpen(false)} className={cls}>{body}</Link>
                ) : (
                  <div key={n.id} className={cls}>{body}</div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
