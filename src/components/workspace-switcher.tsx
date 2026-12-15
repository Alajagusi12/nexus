"use client";

import { useEffect, useState } from "react";
import { ChevronsUpDown, Plus, Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";

type Workspace = { id: string; name: string; slug: string; image: string | null; role: string; memberCount: number };

function Badge({ w, size = 28 }: { w: Workspace; size?: number }) {
  return (
    <span style={{ width: size, height: size }} className="rounded-md bg-emerald-600 text-white flex items-center justify-center text-[12px] font-semibold flex-shrink-0 overflow-hidden">
      {w.image ? <img src={w.image} alt="" className="w-full h-full object-cover" /> : w.name[0]?.toUpperCase()}
    </span>
  );
}

export function WorkspaceSwitcher() {
  const [open, setOpen] = useState(false);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [switching, setSwitching] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);

  async function load() {
    try {
      const res = await fetch("/api/workspaces", { cache: "no-store" });
      const data = await res.json();
      if (data.workspaces) {
        setWorkspaces(data.workspaces);
        setCurrentId(data.currentId);
      }
    } catch {}
  }

  useEffect(() => {
    load();
  }, []);

  async function switchTo(id: string) {
    if (id === currentId) {
      setOpen(false);
      return;
    }
    setSwitching(id);
    try {
      const res = await fetch("/api/workspaces/switch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspaceId: id }) });
      if (!res.ok) throw new Error();
      window.location.href = "/dashboard";
    } catch {
      toast.error("Failed to switch workspace");
      setSwitching(null);
    }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || creating) return;
    setCreating(true);
    try {
      const res = await fetch("/api/workspaces", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name.trim() }) });
      if (!res.ok) throw new Error();
      const created = await res.json();
      toast.success("Workspace created");
      await switchTo(created.id);
    } catch {
      toast.error("Failed to create workspace");
    } finally {
      setCreating(false);
    }
  }

  const current = workspaces.find((w) => w.id === currentId);

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-foreground/[0.05] transition-colors text-left">
        {current ? <Badge w={current} /> : <span className="w-7 h-7 rounded-md bg-foreground/10" />}
        <span className="flex-1 min-w-0">
          <span className="block text-[13px] font-semibold truncate">{current?.name || "Workspace"}</span>
          {current && <span className="block text-[11px] text-muted">{current.memberCount} {current.memberCount === 1 ? "member" : "members"}</span>}
        </span>
        <ChevronsUpDown className="w-4 h-4 text-muted flex-shrink-0" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 right-0 top-full mt-1.5 min-w-[240px] rounded-xl border border-border bg-background shadow-xl z-50 p-1.5">
            <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Workspaces</p>
            <div className="max-h-64 overflow-y-auto">
              {workspaces.map((w) => (
                <button key={w.id} onClick={() => switchTo(w.id)} className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-foreground/[0.05] text-left transition-colors">
                  <Badge w={w} size={24} />
                  <span className="flex-1 min-w-0 text-[13px] font-medium truncate">{w.name}</span>
                  {switching === w.id ? <Loader2 className="w-4 h-4 animate-spin text-muted" /> : w.id === currentId ? <Check className="w-4 h-4 text-emerald-600" /> : null}
                </button>
              ))}
            </div>
            <button onClick={() => { setOpen(false); setShowCreate(true); }} className="w-full mt-1 pt-1 border-t border-border flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-foreground/[0.05] text-[13px] font-medium text-muted hover:text-foreground transition-colors">
              <Plus className="w-4 h-4" /> Create workspace
            </button>
          </div>
        </>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowCreate(false)} />
          <form onSubmit={create} className="relative w-full max-w-sm rounded-2xl border border-border bg-background p-6">
            <button type="button" onClick={() => setShowCreate(false)} className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-foreground/[0.06] flex items-center justify-center" aria-label="Close"><X className="w-4 h-4" /></button>
            <h2 className="text-lg font-semibold !tracking-normal !text-[18px]">Create workspace</h2>
            <p className="mt-1 text-[13px] text-muted">A separate space for a team or project.</p>
            <input autoFocus required value={name} onChange={(e) => setName(e.target.value)} placeholder="Workspace name" className="mt-5 w-full h-10 px-3 rounded-lg border border-border bg-background text-[14px] focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20" />
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setShowCreate(false)} className="h-9 px-4 rounded-lg border border-border hover:bg-foreground/[0.04] text-[13px] font-medium">Cancel</button>
              <button type="submit" disabled={creating || !name.trim()} className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-medium disabled:opacity-60 flex items-center gap-2">
                {creating && <Loader2 className="w-4 h-4 animate-spin" />} Create
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
