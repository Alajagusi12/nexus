"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Loader2, Activity } from "lucide-react";

type AuditLog = {
  id: string; action: string; targetType: string | null; targetId: string | null; metadata: string | null; createdAt: string;
  user: { id: string; name: string | null; email: string; image: string | null };
};

function dayLabel(d: string) {
  const date = new Date(d);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" });
}

function describe(action: string, target: string | null) {
  const words = action.toLowerCase().replace(/_/g, " ");
  return target && !words.includes(target.toLowerCase()) ? `${words} (${target.toLowerCase()})` : words;
}

export default function ActivityPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetch("/api/workspaces/activity", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setLogs(Array.isArray(d) ? d : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = logs.filter((l) => !q || l.action.toLowerCase().includes(q) || (l.user.name || l.user.email).toLowerCase().includes(q));
    const map = new Map<string, AuditLog[]>();
    list.forEach((l) => {
      const k = dayLabel(l.createdAt);
      map.set(k, [...(map.get(k) || []), l]);
    });
    return Array.from(map.entries());
  }, [logs, query]);

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-8">
      <Link href="/dashboard/workspace" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-foreground transition-colors mb-4">
        <ArrowLeft className="w-4 h-4" /> Workspace
      </Link>
      <h1 className="text-2xl md:text-3xl font-semibold">Activity log</h1>
      <p className="mt-1.5 text-[14px] text-muted">A record of what happened in this workspace.</p>

      <div className="relative mt-6">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter by person or action" className="w-full h-10 pl-10 pr-4 rounded-lg border border-border bg-card text-[14px] focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20" />
      </div>

      {loading ? (
        <div className="py-20 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted" /></div>
      ) : groups.length === 0 ? (
        <div className="py-20 text-center">
          <Activity className="w-6 h-6 mx-auto mb-2 text-muted" />
          <p className="text-[14px] text-muted">No activity to show.</p>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {groups.map(([day, items]) => (
            <section key={day}>
              <h2 className="text-[12px] font-semibold uppercase tracking-wider text-muted mb-3 !tracking-wider !text-[12px]">{day}</h2>
              <ul className="rounded-xl border border-border bg-card divide-y divide-border">
                {items.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="w-8 h-8 rounded-full overflow-hidden bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-[11px] font-semibold flex-shrink-0">
                      {l.user.image ? <img src={l.user.image} alt="" className="w-full h-full object-cover" /> : (l.user.name || l.user.email)[0].toUpperCase()}
                    </span>
                    <p className="flex-1 min-w-0 text-[13px]"><span className="font-medium">{l.user.name || l.user.email}</span> <span className="text-muted">{describe(l.action, l.targetType)}</span></p>
                    <span className="text-[11px] text-muted flex-shrink-0">{new Date(l.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
