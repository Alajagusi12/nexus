"use client";

import { useSession } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  MessageSquare, CheckSquare, FileText, Users, ArrowRight, Plus, Clock, AlertCircle, Loader2, Target
} from "lucide-react";

type Conversation = {
  id: string; isGroup?: boolean; displayName?: string;
  otherUser: { name: string | null; email: string; image: string | null } | null;
  lastMessage: { content: string; createdAt: string } | null; updatedAt: string;
};
type Task = { id: string; title: string; status: string; priority: string; dueDate: string | null; createdAt: string; assigneeId: string | null };
type Doc = { id: string; title: string; updatedAt: string };
type Member = { id: string; name: string | null; email: string; image: string | null; lastSeenAt: string | null };

const priorityStyle: Record<string, string> = {
  URGENT: "bg-red-500/10 text-red-600",
  HIGH: "bg-orange-500/10 text-orange-600",
  MEDIUM: "bg-sky-500/10 text-sky-600",
  LOW: "bg-foreground/5 text-muted",
};
const priorityRank: Record<string, number> = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

function timeAgo(date: string) {
  const s = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function Avatar({ name, email, image, size = 32 }: { name: string | null; email: string; image: string | null; size?: number }) {
  const initials = (name || email).split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span style={{ width: size, height: size }} className="rounded-full overflow-hidden bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-[11px] font-semibold flex-shrink-0">
      {image ? <img src={image} alt="" className="w-full h-full object-cover" /> : initials}
    </span>
  );
}

function Panel({ title, href, children, className = "" }: { title: string; href?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-border bg-card ${className}`}>
      <div className="flex items-center justify-between px-5 h-12 border-b border-border">
        <h2 className="text-[14px] font-semibold !tracking-normal !text-[14px]">{title}</h2>
        {href && <Link href={href} className="text-[12px] font-medium text-muted hover:text-foreground flex items-center gap-1 transition-colors">View all <ArrowRight className="w-3 h-3" /></Link>}
      </div>
      {children}
    </section>
  );
}

function Empty({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <div className="py-10 text-center">
      <p className="text-[13px] text-muted mb-3">{text}</p>
      <Link href={href} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border text-[12px] font-medium hover:bg-foreground/[0.04] transition-colors">
        <Plus className="w-3.5 h-3.5" /> {cta}
      </Link>
    </div>
  );
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(true);
  const [chats, setChats] = useState<Conversation[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [team, setTeam] = useState<Member[]>([]);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const get = (url: string, fallback: unknown) => fetch(url, { cache: "no-store" }).then((r) => r.json()).catch(() => fallback);
    Promise.all([
      get("/api/conversations", []),
      get("/api/tasks", []),
      get("/api/documents", []),
      get("/api/notifications", { unreadCount: 0 }),
      fetch("/api/workspaces", { cache: "no-store" }).then((r) => r.json()).then((w) => (w?.currentId ? fetch(`/api/workspaces/${w.currentId}/members`, { cache: "no-store" }).then((r) => r.json()) : [])).catch(() => []),
    ])
      .then(([c, t, d, n, u]) => {
        setChats(Array.isArray(c) ? c : []);
        setTasks(Array.isArray(t) ? t : []);
        setDocs(Array.isArray(d) ? d : []);
        setUnread(n?.unreadCount || 0);
        setTeam(Array.isArray(u) ? u : []);
      })
      .finally(() => setLoading(false));
  }, []);

  const firstName = session?.user?.name?.split(" ")[0] || "there";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const open = useMemo(() => tasks.filter((t) => t.status !== "DONE"), [tasks]);
  const done = tasks.length - open.length;
  const progress = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const overdue = open.filter((t) => t.dueDate && new Date(t.dueDate) < new Date()).length;

  const focus = useMemo(
    () =>
      open
        .filter((t) => !t.assigneeId || t.assigneeId === session?.user?.id)
        .sort((a, b) => (priorityRank[a.priority] ?? 9) - (priorityRank[b.priority] ?? 9))
        .slice(0, 5),
    [open, session?.user?.id]
  );

  const deadlines = useMemo(
    () =>
      open
        .filter((t) => t.dueDate)
        .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
        .slice(0, 4),
    [open]
  );

  const recentDocs = useMemo(() => [...docs].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 4), [docs]);
  const online = team.filter((m) => m.lastSeenAt && Date.now() - new Date(m.lastSeenAt).getTime() < 120000);

  const stats = [
    { label: "Open tasks", value: open.length, icon: CheckSquare, href: "/dashboard/tasks", note: overdue ? `${overdue} overdue` : "On track" },
    { label: "Conversations", value: chats.length, icon: MessageSquare, href: "/dashboard/chat", note: "Active chats" },
    { label: "Documents", value: docs.length, icon: FileText, href: "/dashboard/docs", note: "Shared with team" },
    { label: "Notifications", value: unread, icon: AlertCircle, href: "/dashboard", note: unread ? "Unread" : "All caught up" },
  ];

  if (loading) {
    return <div className="h-full flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted" /></div>;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold">{greeting}, {firstName}</h1>
          <p className="mt-1.5 text-[14px] text-muted">
            {open.length ? `You have ${open.length} open ${open.length === 1 ? "task" : "tasks"}${overdue ? `, ${overdue} overdue` : ""}.` : "Nothing open right now. A good moment to plan ahead."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/tasks" className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-medium flex items-center gap-1.5 transition-colors"><Plus className="w-4 h-4" /> New task</Link>
          <Link href="/dashboard/docs" className="h-9 px-4 rounded-lg border border-border hover:bg-foreground/[0.04] text-[13px] font-medium flex items-center gap-1.5 transition-colors"><FileText className="w-4 h-4" /> New doc</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="rounded-xl border border-border bg-card p-5 hover:border-emerald-600/40 transition-colors">
            <div className="flex items-center justify-between">
              <p className="text-[13px] text-muted">{s.label}</p>
              <s.icon className="w-4 h-4 text-muted" />
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight">{s.value}</p>
            <p className={`mt-1 text-[12px] ${s.note.includes("overdue") ? "text-red-600" : "text-muted"}`}>{s.note}</p>
          </Link>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Panel title="My focus" href="/dashboard/tasks">
            {focus.length === 0 ? (
              <Empty text="No tasks assigned to you yet." href="/dashboard/tasks" cta="Create a task" />
            ) : (
              <ul className="divide-y divide-border">
                {focus.map((t) => (
                  <li key={t.id}>
                    <Link href="/dashboard/tasks" className="flex items-center gap-3 px-5 py-3 hover:bg-foreground/[0.03] transition-colors">
                      <Target className="w-4 h-4 text-muted flex-shrink-0" />
                      <span className="flex-1 min-w-0 truncate text-[14px] font-medium">{t.title}</span>
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md capitalize ${priorityStyle[t.priority] || priorityStyle.LOW}`}>{t.priority.toLowerCase()}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Recent conversations" href="/dashboard/chat">
            {chats.length === 0 ? (
              <Empty text="Start a conversation with your team." href="/dashboard/chat" cta="New message" />
            ) : (
              <ul className="divide-y divide-border">
                {chats.slice(0, 5).map((c) => (
                  <li key={c.id}>
                    <Link href="/dashboard/chat" className="flex items-center gap-3 px-5 py-3 hover:bg-foreground/[0.03] transition-colors">
                      {c.isGroup ? (
                        <span className="w-8 h-8 rounded-full bg-foreground/5 flex items-center justify-center"><Users className="w-4 h-4 text-muted" /></span>
                      ) : (
                        <Avatar name={c.otherUser?.name ?? null} email={c.otherUser?.email || "?"} image={c.otherUser?.image ?? null} />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-medium truncate">{c.displayName || c.otherUser?.name || "Conversation"}</p>
                        <p className="text-[12px] text-muted truncate">{c.lastMessage?.content || "No messages yet"}</p>
                      </div>
                      <span className="text-[11px] text-muted flex-shrink-0">{timeAgo(c.lastMessage?.createdAt || c.updatedAt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <section className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[14px] font-semibold !tracking-normal !text-[14px]">Task progress</h2>
              <span className="text-[13px] font-semibold">{progress}%</span>
            </div>
            <div className="h-2 rounded-full bg-foreground/10 overflow-hidden">
              <div className="h-full rounded-full bg-emerald-600 transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-3 text-[12px] text-muted">{done} of {tasks.length} tasks completed</p>
          </section>

          <Panel title="Upcoming deadlines" href="/dashboard/calendar">
            {deadlines.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-muted">No deadlines set.</p>
            ) : (
              <ul className="divide-y divide-border">
                {deadlines.map((t) => {
                  const late = new Date(t.dueDate!) < new Date();
                  return (
                    <li key={t.id} className="flex items-center gap-3 px-5 py-3">
                      <Clock className={`w-4 h-4 flex-shrink-0 ${late ? "text-red-600" : "text-muted"}`} />
                      <span className="flex-1 min-w-0 truncate text-[13px] font-medium">{t.title}</span>
                      <span className={`text-[11px] flex-shrink-0 ${late ? "text-red-600 font-semibold" : "text-muted"}`}>
                        {new Date(t.dueDate!).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel title="Recent documents" href="/dashboard/docs">
            {recentDocs.length === 0 ? (
              <Empty text="No documents yet." href="/dashboard/docs" cta="New document" />
            ) : (
              <ul className="divide-y divide-border">
                {recentDocs.map((d) => (
                  <li key={d.id}>
                    <Link href="/dashboard/docs" className="flex items-center gap-3 px-5 py-3 hover:bg-foreground/[0.03] transition-colors">
                      <FileText className="w-4 h-4 text-muted flex-shrink-0" />
                      <span className="flex-1 min-w-0 truncate text-[13px] font-medium">{d.title}</span>
                      <span className="text-[11px] text-muted flex-shrink-0">{timeAgo(d.updatedAt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {online.length > 0 && (
            <section className="rounded-xl border border-border bg-card p-5">
              <h2 className="text-[14px] font-semibold !tracking-normal !text-[14px] mb-3">Online now</h2>
              <div className="flex flex-wrap gap-2">
                {online.slice(0, 8).map((m) => (
                  <span key={m.id} title={m.name || m.email} className="relative">
                    <Avatar name={m.name} email={m.email} image={m.image} />
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-card" />
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
