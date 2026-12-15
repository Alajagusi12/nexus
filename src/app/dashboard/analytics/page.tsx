"use client";

import { useEffect, useState } from "react";
import { AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { MessageSquare, CheckSquare, FileText, Users, TrendingUp, TrendingDown, Loader2, Trophy } from "lucide-react";

type Analytics = {
  totals: { messages: number; tasks: number; completedTasks: number; documents: number; conversations: number };
  messagesChart: { date: string; count: number }[];
  tasksChart: { name: string; value: number; color: string }[];
  topUsers: { id: string; name: string; email: string; image: string | null; count: number }[];
  recentActivity: { id: string; content: string; userName: string; userImage: string | null; createdAt: string }[];
};

function timeAgo(date: string) {
  const s = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function Avatar({ name, image }: { name: string; image: string | null }) {
  return (
    <span className="w-8 h-8 rounded-full overflow-hidden bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-[11px] font-semibold flex-shrink-0">
      {image ? <img src={image} alt="" className="w-full h-full object-cover" /> : name?.[0]?.toUpperCase() || "?"}
    </span>
  );
}

function ChartTip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2 shadow-lg">
      <p className="text-[11px] text-muted">{label}</p>
      <p className="text-[13px] font-semibold">{payload[0].value} messages</p>
    </div>
  );
}

export default function AnalyticsPage() {
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics", { cache: "no-store" })
      .then((r) => r.json())
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-full min-h-[400px] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted" /></div>;
  }
  if (!data?.totals) return <div className="p-12 text-center text-[14px] text-muted">Analytics could not be loaded.</div>;

  const { totals, messagesChart, tasksChart, topUsers, recentActivity } = data;
  const completion = totals.tasks ? Math.round((totals.completedTasks / totals.tasks) * 100) : 0;
  const weekTotal = messagesChart.reduce((n, d) => n + d.count, 0);
  const avg = messagesChart.length ? Math.round(weekTotal / messagesChart.length) : 0;
  const mid = Math.floor(messagesChart.length / 2);
  const first = messagesChart.slice(0, mid).reduce((n, d) => n + d.count, 0);
  const second = messagesChart.slice(mid).reduce((n, d) => n + d.count, 0);
  const trend = first === 0 ? (second > 0 ? 100 : 0) : Math.round(((second - first) / first) * 100);
  const taskTotal = tasksChart.reduce((n, t) => n + t.value, 0);

  const cards = [
    { label: "Messages", value: totals.messages, icon: MessageSquare, note: `${trend >= 0 ? "+" : ""}${trend}% this week`, up: trend >= 0 },
    { label: "Tasks", value: totals.tasks, icon: CheckSquare, note: `${completion}% completed` },
    { label: "Documents", value: totals.documents, icon: FileText, note: "In this workspace" },
    { label: "Conversations", value: totals.conversations, icon: Users, note: "Active chats" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-semibold">Analytics</h1>
        <p className="mt-1.5 text-[14px] text-muted">Activity across your workspace over the last 7 days.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-[13px] text-muted">{c.label}</p>
              <c.icon className="w-4 h-4 text-muted" />
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight">{c.value.toLocaleString()}</p>
            <p className={`mt-1 text-[12px] flex items-center gap-1 ${c.up === undefined ? "text-muted" : c.up ? "text-emerald-600" : "text-red-600"}`}>
              {c.up !== undefined && (c.up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />)}
              {c.note}
            </p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 rounded-xl border border-border bg-card p-5">
          <div className="flex items-start justify-between mb-5">
            <div>
              <h2 className="text-[14px] font-semibold !tracking-normal !text-[14px]">Message activity</h2>
              <p className="text-[12px] text-muted mt-0.5">{weekTotal} total, {avg} per day on average</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={messagesChart} margin={{ top: 8, right: 0, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="msgFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#059669" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border) / 0.6)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: "rgb(var(--muted))", fontSize: 11 }} axisLine={false} tickLine={false} dy={8} />
                <YAxis tick={{ fill: "rgb(var(--muted))", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTip />} cursor={{ stroke: "rgb(var(--border))" }} />
                <Area type="monotone" dataKey="count" stroke="#059669" strokeWidth={2} fill="url(#msgFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-5 flex flex-col">
          <h2 className="text-[14px] font-semibold !tracking-normal !text-[14px]">Task breakdown</h2>
          <p className="text-[12px] text-muted mt-0.5 mb-3">By current status</p>
          {taskTotal === 0 ? (
            <div className="flex-1 flex items-center justify-center text-[13px] text-muted py-10">No tasks yet</div>
          ) : (
            <>
              <div className="h-44 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={tasksChart.filter((t) => t.value > 0)} dataKey="value" nameKey="name" innerRadius={54} outerRadius={74} paddingAngle={3} stroke="none">
                      {tasksChart.filter((t) => t.value > 0).map((t) => <Cell key={t.name} fill={t.color} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-semibold">{completion}%</span>
                  <span className="text-[11px] text-muted">done</span>
                </div>
              </div>
              <ul className="mt-3 space-y-2">
                {tasksChart.map((t) => (
                  <li key={t.name} className="flex items-center gap-2 text-[13px]">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: t.color }} />
                    <span className="flex-1 text-muted">{t.name}</span>
                    <span className="font-medium">{t.value}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-border bg-card">
          <div className="px-5 h-12 border-b border-border flex items-center gap-2">
            <Trophy className="w-4 h-4 text-muted" />
            <h2 className="text-[14px] font-semibold !tracking-normal !text-[14px]">Top contributors</h2>
          </div>
          {topUsers.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-muted">No activity yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {topUsers.slice(0, 5).map((u, i) => (
                <li key={u.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="w-5 text-[12px] font-semibold text-muted">{i + 1}</span>
                  <Avatar name={u.name} image={u.image} />
                  <span className="flex-1 min-w-0 truncate text-[13px] font-medium">{u.name || u.email}</span>
                  <span className="text-[12px] text-muted">{u.count} messages</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-card">
          <div className="px-5 h-12 border-b border-border flex items-center">
            <h2 className="text-[14px] font-semibold !tracking-normal !text-[14px]">Recent activity</h2>
          </div>
          {recentActivity.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-muted">Nothing yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {recentActivity.slice(0, 5).map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                  <Avatar name={a.userName} image={a.userImage} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] truncate"><span className="font-medium">{a.userName}</span> <span className="text-muted">{a.content}</span></p>
                  </div>
                  <span className="text-[11px] text-muted flex-shrink-0">{timeAgo(a.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
