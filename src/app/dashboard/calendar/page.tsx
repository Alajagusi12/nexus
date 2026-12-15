"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, CheckSquare, Plus, Loader2 } from "lucide-react";

type Task = { id: string; title: string; status: string; priority: string; dueDate: string | null };

const dot: Record<string, string> = {
  URGENT: "bg-red-500",
  HIGH: "bg-orange-500",
  MEDIUM: "bg-sky-500",
  LOW: "bg-zinc-400",
};

const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function CalendarPage() {
  const [current, setCurrent] = useState(new Date());
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Date>(new Date());
  const [showDone, setShowDone] = useState(true);

  useEffect(() => {
    fetch("/api/tasks", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setTasks(Array.isArray(d) ? d : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const year = current.getFullYear();
  const month = current.getMonth();

  const days = useMemo(() => {
    const first = new Date(year, month, 1).getDay();
    const count = new Date(year, month + 1, 0).getDate();
    return [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => new Date(year, month, i + 1))] as (Date | null)[];
  }, [year, month]);

  const byDate = useMemo(() => {
    const map: Record<string, Task[]> = {};
    tasks.forEach((t) => {
      if (!t.dueDate || (!showDone && t.status === "DONE")) return;
      const k = key(new Date(t.dueDate));
      (map[k] ||= []).push(t);
    });
    return map;
  }, [tasks, showDone]);

  const todayKey = key(new Date());
  const selectedTasks = byDate[key(selected)] || [];
  const monthTasks = days.reduce((n, d) => n + (d ? (byDate[key(d)]?.length || 0) : 0), 0);

  if (loading) {
    return <div className="h-full min-h-[400px] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted" /></div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 min-h-full flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold">{current.toLocaleString("default", { month: "long" })} {year}</h1>
          <p className="mt-1.5 text-[14px] text-muted">{monthTasks} {monthTasks === 1 ? "task" : "tasks"} due this month</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-[13px] text-muted mr-2 cursor-pointer">
            <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} className="accent-emerald-600" /> Completed
          </label>
          <button onClick={() => { setCurrent(new Date()); setSelected(new Date()); }} className="h-9 px-3 rounded-lg border border-border text-[13px] font-medium hover:bg-foreground/[0.04] transition-colors">Today</button>
          <div className="flex rounded-lg border border-border overflow-hidden">
            <button onClick={() => setCurrent(new Date(year, month - 1, 1))} className="h-9 w-9 flex items-center justify-center hover:bg-foreground/[0.04] border-r border-border" aria-label="Previous month"><ChevronLeft className="w-4 h-4" /></button>
            <button onClick={() => setCurrent(new Date(year, month + 1, 1))} className="h-9 w-9 flex items-center justify-center hover:bg-foreground/[0.04]" aria-label="Next month"><ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row gap-6 min-h-0">
        <div className="flex-1 rounded-xl border border-border bg-card overflow-hidden flex flex-col">
          <div className="grid grid-cols-7 border-b border-border">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="py-2.5 text-center text-[11px] font-semibold text-muted uppercase tracking-wider">{d}</div>
            ))}
          </div>
          <div className="flex-1 grid grid-cols-7 auto-rows-fr">
            {days.map((date, i) => {
              if (!date) return <div key={`e${i}`} className="border-b border-r border-border/60 bg-foreground/[0.015]" />;
              const k = key(date);
              const list = byDate[k] || [];
              const isToday = k === todayKey;
              const isSel = k === key(selected);
              return (
                <button key={k} onClick={() => setSelected(date)} className={`min-h-[84px] p-2 border-b border-r border-border/60 text-left flex flex-col transition-colors ${isSel ? "bg-emerald-600/[0.07]" : "hover:bg-foreground/[0.03]"}`}>
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[12px] font-medium mb-1 ${isToday ? "bg-emerald-600 text-white" : ""}`}>{date.getDate()}</span>
                  <div className="space-y-1 min-w-0">
                    {list.slice(0, 2).map((t) => (
                      <div key={t.id} className="flex items-center gap-1.5 min-w-0">
                        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${dot[t.priority] || dot.LOW}`} />
                        <span className={`text-[11px] truncate ${t.status === "DONE" ? "line-through text-muted" : ""}`}>{t.title}</span>
                      </div>
                    ))}
                    {list.length > 2 && <span className="text-[10px] font-medium text-muted pl-3">+{list.length - 2} more</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <aside className="w-full lg:w-80 flex-shrink-0 rounded-xl border border-border bg-card flex flex-col">
          <div className="px-5 h-14 border-b border-border flex items-center">
            <h2 className="text-[14px] font-semibold !tracking-normal !text-[14px]">
              {selected.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" })}
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-[160px]">
            {selectedTasks.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-8">
                <CheckSquare className="w-5 h-5 text-muted mb-2" />
                <p className="text-[13px] font-medium">Nothing due</p>
                <p className="text-[12px] text-muted mt-0.5">This day is clear.</p>
              </div>
            ) : (
              selectedTasks.map((t) => (
                <Link key={t.id} href="/dashboard/tasks" className="flex items-start gap-3 p-3 rounded-lg border border-border hover:border-emerald-600/40 transition-colors">
                  <span className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${dot[t.priority] || dot.LOW}`} />
                  <div className="min-w-0">
                    <p className={`text-[13px] font-medium leading-snug ${t.status === "DONE" ? "line-through text-muted" : ""}`}>{t.title}</p>
                    <p className="mt-1 text-[11px] text-muted capitalize">{t.priority.toLowerCase()}{t.status === "DONE" ? " · completed" : ""}</p>
                  </div>
                </Link>
              ))
            )}
          </div>
          <div className="p-3 border-t border-border">
            <Link href="/dashboard/tasks" className="h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-medium flex items-center justify-center gap-1.5 transition-colors">
              <Plus className="w-4 h-4" /> Add task
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
