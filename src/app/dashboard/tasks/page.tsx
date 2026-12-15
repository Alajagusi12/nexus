"use client";

import { useState, useEffect, useMemo } from "react";
import { useSession } from "next-auth/react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { Plus, X, Trash2, Loader2, Calendar, Search, MessageSquare, CheckSquare, Square, Send } from "lucide-react";

type Status = "TODO" | "IN_PROGRESS" | "REVIEW" | "DONE";
type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
type Person = { id: string; name: string | null; email: string; image?: string | null };
type Task = {
  id: string; title: string; description: string | null; status: Status; priority: Priority;
  dueDate: string | null; order: number; creatorId: string; assigneeId: string | null;
  creator: Person; assignee: Person | null;
  subtasks?: { id: string; title: string; completed: boolean }[];
  comments?: { id: string; content: string; createdAt: string; user: { name: string | null; image: string | null } }[];
  labels?: string[];
};

const COLUMNS: { id: Status; label: string; dot: string }[] = [
  { id: "TODO", label: "To do", dot: "bg-zinc-400" },
  { id: "IN_PROGRESS", label: "In progress", dot: "bg-emerald-500" },
  { id: "REVIEW", label: "In review", dot: "bg-amber-500" },
  { id: "DONE", label: "Done", dot: "bg-sky-500" },
];

const PRIORITY: Record<Priority, string> = {
  LOW: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400",
  MEDIUM: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  HIGH: "bg-orange-500/10 text-orange-600 dark:text-orange-400",
  URGENT: "bg-red-500/10 text-red-600 dark:text-red-400",
};

const field = "w-full h-10 px-3 rounded-lg border border-border bg-background text-[14px] focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 transition";

function dueState(d: string | null, status: Status) {
  if (!d || status === "DONE") return "text-muted";
  const due = new Date(d);
  due.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (due < today) return "text-red-600 font-medium";
  if (due.getTime() === today.getTime()) return "text-orange-600 font-medium";
  return "text-muted";
}

function Avatar({ p, size = 22 }: { p: Person; size?: number }) {
  return (
    <span title={p.name || p.email} style={{ width: size, height: size }} className="rounded-full overflow-hidden bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-[10px] font-semibold flex-shrink-0">
      {p.image ? <img src={p.image} alt="" className="w-full h-full object-cover" /> : (p.name || p.email)[0].toUpperCase()}
    </span>
  );
}

export default function TasksPage() {
  const { data: session } = useSession();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [team, setTeam] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "ALL">("ALL");
  const [mineOnly, setMineOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [newStatus, setNewStatus] = useState<Status>("TODO");
  const [form, setForm] = useState({ title: "", description: "", priority: "MEDIUM" as Priority, dueDate: "" });
  const [creating, setCreating] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<Status | null>(null);
  const [subtask, setSubtask] = useState("");
  const [label, setLabel] = useState("");
  const [comment, setComment] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const selected = tasks.find((t) => t.id === selectedId) || null;

  async function load() {
    try {
      const res = await fetch("/api/tasks", { cache: "no-store" });
      const data = await res.json();
      setTasks(Array.isArray(data) ? data : []);
    } catch {
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    (async () => {
      try {
        const ws = await (await fetch("/api/workspaces", { cache: "no-store" })).json();
        if (!ws.currentId) return;
        const m = await (await fetch(`/api/workspaces/${ws.currentId}/members`, { cache: "no-store" })).json();
        setTeam(Array.isArray(m) ? m : []);
      } catch {}
    })();
    const channel = supabase
      .channel("tasks-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "Task" }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setShowNew(false);
        setSelectedId(null);
        setConfirmDelete(false);
        return;
      }
      const t = e.target as HTMLElement;
      if (e.key.toLowerCase() === "n" && !showNew && !selectedId && !e.metaKey && !e.ctrlKey && t.tagName !== "INPUT" && t.tagName !== "TEXTAREA" && t.tagName !== "SELECT" && !t.isContentEditable) {
        e.preventDefault();
        setNewStatus("TODO");
        setShowNew(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showNew, selectedId]);

  async function update(id: string, updates: Partial<Task>) {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
    try {
      const res = await fetch(`/api/tasks/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(updates) });
      if (!res.ok) throw new Error();
    } catch {
      toast.error("Could not save changes");
      load();
    }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || creating) return;
    setCreating(true);
    try {
      const res = await fetch("/api/tasks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, status: newStatus }) });
      if (!res.ok) throw new Error();
      setForm({ title: "", description: "", priority: "MEDIUM", dueDate: "" });
      setShowNew(false);
      load();
      toast.success("Task created");
    } catch {
      toast.error("Failed to create task");
    } finally {
      setCreating(false);
    }
  }

  async function remove(id: string) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setSelectedId(null);
    setConfirmDelete(false);
    try {
      const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Task deleted");
    } catch {
      toast.error("Failed to delete task");
      load();
    }
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter(
      (t) =>
        (!q || t.title.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q)) &&
        (priorityFilter === "ALL" || t.priority === priorityFilter) &&
        (!mineOnly || t.assigneeId === session?.user?.id)
    );
  }, [tasks, query, priorityFilter, mineOnly, session?.user?.id]);

  const done = tasks.filter((t) => t.status === "DONE").length;
  const progress = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  return (
    <div className="h-full flex flex-col px-4 md:px-8 py-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5 flex-shrink-0">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold">Tasks</h1>
          <div className="mt-2 flex items-center gap-3">
            <div className="w-40 h-1.5 rounded-full bg-foreground/10 overflow-hidden"><div className="h-full bg-emerald-600 transition-all" style={{ width: `${progress}%` }} /></div>
            <p className="text-[13px] text-muted">{done} of {tasks.length} done</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 lg:w-60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tasks" className={`${field} pl-9`} />
          </div>
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value as Priority | "ALL")} className={`${field} w-auto`}>
            <option value="ALL">All priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <button onClick={() => setMineOnly((v) => !v)} className={`h-10 px-3.5 rounded-lg border text-[13px] font-medium transition-colors ${mineOnly ? "border-emerald-600 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400" : "border-border hover:bg-foreground/[0.04]"}`}>My tasks</button>
          <button onClick={() => { setNewStatus("TODO"); setShowNew(true); }} className="h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-medium flex items-center gap-1.5 transition-colors">
            <Plus className="w-4 h-4" /> New task
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted" /></div>
      ) : (
        <div className="flex-1 min-h-0 flex gap-4 overflow-x-auto pb-2">
          {COLUMNS.map((col) => {
            const list = visible.filter((t) => t.status === col.id).sort((a, b) => a.order - b.order);
            return (
              <div
                key={col.id}
                onDragOver={(e) => { e.preventDefault(); setOverCol(col.id); }}
                onDragLeave={() => setOverCol(null)}
                onDrop={(e) => { e.preventDefault(); if (dragId) update(dragId, { status: col.id }); setDragId(null); setOverCol(null); }}
                className={`min-w-[280px] flex-1 rounded-xl border flex flex-col transition-colors ${overCol === col.id ? "border-emerald-600/50 bg-emerald-600/[0.04]" : "border-border bg-card"}`}
              >
                <div className="px-4 h-12 flex items-center justify-between flex-shrink-0">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                    <h3 className="text-[13px] font-semibold !tracking-normal !text-[13px]">{col.label}</h3>
                    <span className="text-[12px] text-muted">{list.length}</span>
                  </div>
                  <button onClick={() => { setNewStatus(col.id); setShowNew(true); }} className="w-7 h-7 rounded-md text-muted hover:bg-foreground/[0.06] hover:text-foreground flex items-center justify-center transition-colors" aria-label={`Add task to ${col.label}`}><Plus className="w-4 h-4" /></button>
                </div>
                <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-2.5">
                  {list.map((t) => {
                    const subs = t.subtasks?.length || 0;
                    const subsDone = t.subtasks?.filter((s) => s.completed).length || 0;
                    return (
                      <div
                        key={t.id}
                        draggable
                        onDragStart={() => setDragId(t.id)}
                        onDragEnd={() => { setDragId(null); setOverCol(null); }}
                        onClick={() => { setSelectedId(t.id); setConfirmDelete(false); }}
                        className={`rounded-lg border border-border bg-background p-3.5 cursor-pointer hover:border-emerald-600/40 transition-colors ${dragId === t.id ? "opacity-40" : ""}`}
                      >
                        <p className={`text-[13.5px] font-medium leading-snug ${t.status === "DONE" ? "line-through text-muted" : ""}`}>{t.title}</p>
                        {t.labels && t.labels.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">{t.labels.map((l) => <span key={l} className="text-[10.5px] px-1.5 py-0.5 rounded bg-foreground/5 text-muted">{l}</span>)}</div>
                        )}
                        <div className="mt-3 flex items-center gap-2.5">
                          <span className={`text-[10.5px] font-semibold px-1.5 py-0.5 rounded capitalize ${PRIORITY[t.priority]}`}>{t.priority.toLowerCase()}</span>
                          {t.dueDate && <span className={`text-[11px] flex items-center gap-1 ${dueState(t.dueDate, t.status)}`}><Calendar className="w-3 h-3" />{new Date(t.dueDate).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>}
                          {subs > 0 && <span className="text-[11px] text-muted flex items-center gap-1"><CheckSquare className="w-3 h-3" />{subsDone}/{subs}</span>}
                          {!!t.comments?.length && <span className="text-[11px] text-muted flex items-center gap-1"><MessageSquare className="w-3 h-3" />{t.comments.length}</span>}
                          <span className="ml-auto">{t.assignee && <Avatar p={t.assignee} />}</span>
                        </div>
                      </div>
                    );
                  })}
                  {list.length === 0 && <p className="text-center text-[12px] text-muted py-6">No tasks</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowNew(false)} />
          <form onSubmit={create} className="relative w-full max-w-md rounded-2xl border border-border bg-background p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold !tracking-normal !text-[18px]">New task</h2>
              <button type="button" onClick={() => setShowNew(false)} className="w-8 h-8 rounded-lg hover:bg-foreground/[0.06] flex items-center justify-center" aria-label="Close"><X className="w-4 h-4" /></button>
            </div>
            <input autoFocus required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Task title" className={field} />
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} placeholder="Description (optional)" className={`${field} h-auto py-2.5 resize-none`} />
            <div className="grid grid-cols-2 gap-3">
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })} className={field}>
                {(["LOW", "MEDIUM", "HIGH", "URGENT"] as Priority[]).map((p) => <option key={p} value={p}>{p[0] + p.slice(1).toLowerCase()}</option>)}
              </select>
              <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className={field} />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setShowNew(false)} className="h-9 px-4 rounded-lg border border-border hover:bg-foreground/[0.04] text-[13px] font-medium">Cancel</button>
              <button type="submit" disabled={creating || !form.title.trim()} className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-medium disabled:opacity-60 flex items-center gap-2">
                {creating && <Loader2 className="w-4 h-4 animate-spin" />} Create task
              </button>
            </div>
          </form>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSelectedId(null)} />
          <aside className="relative w-full max-w-lg bg-background border-l border-border h-full flex flex-col">
            <div className="h-14 px-6 border-b border-border flex items-center justify-between flex-shrink-0">
              <select value={selected.status} onChange={(e) => update(selected.id, { status: e.target.value as Status })} className="h-8 px-2 rounded-lg border border-border bg-card text-[12px] font-medium focus:outline-none">
                {COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
              <div className="flex items-center gap-1">
                {confirmDelete ? (
                  <>
                    <button onClick={() => remove(selected.id)} className="h-8 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[12px] font-medium">Delete task</button>
                    <button onClick={() => setConfirmDelete(false)} className="h-8 px-3 rounded-lg hover:bg-foreground/[0.06] text-[12px] font-medium">Cancel</button>
                  </>
                ) : (
                  <button onClick={() => setConfirmDelete(true)} className="w-8 h-8 rounded-lg text-muted hover:text-red-600 hover:bg-red-500/10 flex items-center justify-center" aria-label="Delete task"><Trash2 className="w-4 h-4" /></button>
                )}
                <button onClick={() => setSelectedId(null)} className="w-8 h-8 rounded-lg hover:bg-foreground/[0.06] flex items-center justify-center" aria-label="Close"><X className="w-4 h-4" /></button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <input
                value={selected.title}
                onChange={(e) => setTasks((p) => p.map((t) => (t.id === selected.id ? { ...t, title: e.target.value } : t)))}
                onBlur={(e) => e.target.value.trim() && update(selected.id, { title: e.target.value.trim() })}
                className="w-full text-xl font-semibold bg-transparent focus:outline-none"
              />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[12px] text-muted mb-1.5">Priority</p>
                  <select value={selected.priority} onChange={(e) => update(selected.id, { priority: e.target.value as Priority })} className={field}>
                    {(["LOW", "MEDIUM", "HIGH", "URGENT"] as Priority[]).map((p) => <option key={p} value={p}>{p[0] + p.slice(1).toLowerCase()}</option>)}
                  </select>
                </div>
                <div>
                  <p className="text-[12px] text-muted mb-1.5">Due date</p>
                  <input type="date" value={selected.dueDate ? selected.dueDate.slice(0, 10) : ""} onChange={(e) => update(selected.id, { dueDate: e.target.value || null })} className={field} />
                </div>
                <div className="col-span-2">
                  <p className="text-[12px] text-muted mb-1.5">Assignee</p>
                  <select value={selected.assigneeId || ""} onChange={(e) => update(selected.id, { assigneeId: e.target.value || null, assignee: team.find((m) => m.id === e.target.value) || null })} className={field}>
                    <option value="">Unassigned</option>
                    {team.map((m) => <option key={m.id} value={m.id}>{m.name || m.email}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <p className="text-[12px] text-muted mb-1.5">Description</p>
                <textarea
                  value={selected.description || ""}
                  onChange={(e) => setTasks((p) => p.map((t) => (t.id === selected.id ? { ...t, description: e.target.value } : t)))}
                  onBlur={(e) => update(selected.id, { description: e.target.value })}
                  rows={4}
                  placeholder="Add more detail"
                  className={`${field} h-auto py-2.5 resize-none`}
                />
              </div>

              <div>
                <p className="text-[12px] text-muted mb-1.5">Labels</p>
                <div className="flex flex-wrap gap-1.5">
                  {selected.labels?.map((l) => (
                    <span key={l} className="text-[12px] pl-2 pr-1 py-1 rounded-md bg-foreground/5 flex items-center gap-1">
                      {l}
                      <button onClick={() => update(selected.id, { labels: selected.labels!.filter((x) => x !== l) })} className="w-4 h-4 rounded hover:bg-foreground/10 flex items-center justify-center" aria-label={`Remove ${l}`}><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                  <input
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && label.trim()) {
                        e.preventDefault();
                        update(selected.id, { labels: [...(selected.labels || []), label.trim()] });
                        setLabel("");
                      }
                    }}
                    placeholder="Add label"
                    className="h-7 w-24 px-2 text-[12px] bg-transparent border border-dashed border-border rounded-md focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div>
                <p className="text-[12px] text-muted mb-2">Subtasks {selected.subtasks?.length ? `(${selected.subtasks.filter((s) => s.completed).length}/${selected.subtasks.length})` : ""}</p>
                <div className="space-y-1">
                  {selected.subtasks?.map((s) => (
                    <div key={s.id} className="group flex items-center gap-2.5 py-1">
                      <button onClick={() => update(selected.id, { subtasks: selected.subtasks!.map((x) => (x.id === s.id ? { ...x, completed: !x.completed } : x)) })} className="text-muted hover:text-emerald-600" aria-label="Toggle subtask">
                        {s.completed ? <CheckSquare className="w-4 h-4 text-emerald-600" /> : <Square className="w-4 h-4" />}
                      </button>
                      <span className={`flex-1 text-[13px] ${s.completed ? "line-through text-muted" : ""}`}>{s.title}</span>
                      <button onClick={() => update(selected.id, { subtasks: selected.subtasks!.filter((x) => x.id !== s.id) })} className="opacity-0 group-hover:opacity-100 text-muted hover:text-red-600" aria-label="Remove subtask"><X className="w-3.5 h-3.5" /></button>
                    </div>
                  ))}
                </div>
                <input
                  value={subtask}
                  onChange={(e) => setSubtask(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && subtask.trim()) {
                      e.preventDefault();
                      update(selected.id, { subtasks: [...(selected.subtasks || []), { id: Date.now().toString(), title: subtask.trim(), completed: false }] });
                      setSubtask("");
                    }
                  }}
                  placeholder="Add a subtask and press Enter"
                  className={`${field} mt-2 h-9 text-[13px]`}
                />
              </div>

              <div>
                <p className="text-[12px] text-muted mb-2">Comments</p>
                <div className="space-y-3">
                  {selected.comments?.map((c) => (
                    <div key={c.id} className="flex gap-2.5">
                      <Avatar p={{ id: c.id, name: c.user.name, email: "?", image: c.user.image }} size={26} />
                      <div className="min-w-0">
                        <p className="text-[12px]"><span className="font-medium">{c.user.name || "User"}</span> <span className="text-muted">{new Date(c.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span></p>
                        <p className="text-[13px] mt-0.5 break-words">{c.content}</p>
                      </div>
                    </div>
                  ))}
                  {!selected.comments?.length && <p className="text-[13px] text-muted">No comments yet.</p>}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!comment.trim()) return;
                    const entry = { id: Date.now().toString(), content: comment.trim(), createdAt: new Date().toISOString(), user: { name: session?.user?.name || "User", image: session?.user?.image || null } };
                    update(selected.id, { comments: [...(selected.comments || []), entry] });
                    setComment("");
                  }}
                  className="relative mt-3"
                >
                  <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Write a comment" className={`${field} pr-10`} />
                  <button type="submit" disabled={!comment.trim()} className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-md text-emerald-600 hover:bg-emerald-600/10 disabled:opacity-40 flex items-center justify-center" aria-label="Send comment"><Send className="w-4 h-4" /></button>
                </form>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
