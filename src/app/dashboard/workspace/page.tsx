"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Loader2, Crown, Shield, Search, X } from "lucide-react";
import { toast } from "sonner";

type Workspace = { id: string; name: string; slug: string; image: string | null; role: string; memberCount: number; isCurrent: boolean };
type Member = { id: string; name: string | null; email: string; image: string | null; role: string; joinedAt: string; lastSeenAt: string | null };

const roles = ["ADMIN", "MEMBER", "GUEST"];
const btn = "h-9 px-4 rounded-lg text-[13px] font-medium transition-colors disabled:opacity-60 flex items-center gap-2";

function Dialog({ title, text, confirmLabel, danger, busy, onConfirm, onClose, children }: {
  title: string; text: string; confirmLabel: string; danger?: boolean; busy: boolean;
  onConfirm: () => void; onClose: () => void; children?: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-background p-6">
        <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-foreground/[0.06] flex items-center justify-center" aria-label="Close"><X className="w-4 h-4" /></button>
        <h2 className="text-lg font-semibold !tracking-normal !text-[18px]">{title}</h2>
        <p className="mt-2 text-[13px] text-muted leading-relaxed">{text}</p>
        {children}
        <div className="mt-6 flex justify-end gap-2">
          <button onClick={onClose} className={`${btn} border border-border hover:bg-foreground/[0.04]`}>Cancel</button>
          <button onClick={onConfirm} disabled={busy} className={`${btn} text-white ${danger ? "bg-red-600 hover:bg-red-700" : "bg-emerald-600 hover:bg-emerald-700"}`}>
            {busy && <Loader2 className="w-4 h-4 animate-spin" />} {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function WorkspacePage() {
  const { data: session } = useSession();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<Member | null>(null);
  const [transferTarget, setTransferTarget] = useState<Member | null>(null);
  const [showDelete, setShowDelete] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [showLeave, setShowLeave] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const ws = await (await fetch("/api/workspaces", { cache: "no-store" })).json();
        const current = ws.workspaces?.find((w: Workspace) => w.id === ws.currentId);
        if (!current) return;
        setWorkspace(current);
        setName(current.name);
        const mem = await (await fetch(`/api/workspaces/${current.id}/members`, { cache: "no-store" })).json();
        setMembers(Array.isArray(mem) ? mem : []);
      } catch {
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const base = workspace ? `/api/workspaces/${workspace.id}` : "";
  const json = { "Content-Type": "application/json" };
  const isOwner = workspace?.role === "OWNER";
  const canManage = isOwner || workspace?.role === "ADMIN";

  async function run(fn: () => Promise<void>, fail: string) {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast.error(e instanceof Error && e.message !== "Failed" ? e.message : fail);
      setBusy(false);
    }
  }

  async function rename(e: React.FormEvent) {
    e.preventDefault();
    if (!workspace || !name.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(base, { method: "PATCH", headers: json, body: JSON.stringify({ name: name.trim() }) });
      if (!res.ok) throw new Error();
      setWorkspace({ ...workspace, name: name.trim() });
      toast.success("Workspace renamed");
    } catch {
      toast.error("Failed to rename");
    } finally {
      setSaving(false);
    }
  }

  async function changeRole(id: string, role: string) {
    try {
      const res = await fetch(`${base}/members/${id}`, { method: "PATCH", headers: json, body: JSON.stringify({ role }) });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setMembers((p) => p.map((m) => (m.id === id ? { ...m, role: updated.role } : m)));
      toast.success("Role updated");
    } catch {
      toast.error("Failed to update role");
    }
  }

  const remove = () => run(async () => {
    const res = await fetch(`${base}/members/${removeTarget!.id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed");
    setMembers((p) => p.filter((m) => m.id !== removeTarget!.id));
    setRemoveTarget(null);
    setBusy(false);
    toast.success("Member removed");
  }, "Failed to remove member");

  const transfer = () => run(async () => {
    const res = await fetch(`${base}/transfer`, { method: "POST", headers: json, body: JSON.stringify({ newOwnerId: transferTarget!.id }) });
    if (!res.ok) throw new Error("Failed");
    toast.success("Ownership transferred");
    window.location.reload();
  }, "Failed to transfer ownership");

  const leave = () => run(async () => {
    const res = await fetch(`${base}/members/${session?.user?.id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed");
    window.location.href = "/dashboard";
  }, "Failed to leave workspace");

  const destroy = () => run(async () => {
    const res = await fetch(base, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed");
    window.location.href = "/dashboard";
  }, "Failed to delete workspace");

  if (loading) {
    return <div className="h-full min-h-[400px] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted" /></div>;
  }
  if (!workspace) return <div className="p-12 text-center text-[14px] text-muted">No workspace found.</div>;

  const q = query.trim().toLowerCase();
  const list = members.filter((m) => !q || m.name?.toLowerCase().includes(q) || m.email.toLowerCase().includes(q));

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-8">
      <h1 className="text-2xl md:text-3xl font-semibold">Workspace</h1>
      <p className="mt-1.5 text-[14px] text-muted">Manage {workspace.name}, its members and permissions.</p>

      <section className="mt-8 rounded-xl border border-border bg-card p-6">
        <h2 className="text-[15px] font-semibold !tracking-normal !text-[15px]">General</h2>
        <form onSubmit={rename} className="mt-4 flex flex-col sm:flex-row gap-3 sm:items-end">
          <div className="flex-1">
            <label className="block text-[13px] font-medium mb-2">Workspace name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} disabled={!canManage} className="w-full h-10 px-3 rounded-lg border border-border bg-background text-[14px] focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 disabled:opacity-60" />
          </div>
          {canManage && (
            <button type="submit" disabled={saving || name.trim() === workspace.name} className={`${btn} h-10 bg-emerald-600 hover:bg-emerald-700 text-white`}>
              {saving && <Loader2 className="w-4 h-4 animate-spin" />} Save
            </button>
          )}
        </form>
      </section>

      <section className="mt-6 rounded-xl border border-border bg-card">
        <div className="px-6 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold !tracking-normal !text-[15px]">Members ({members.length})</h2>
          <div className="relative sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search members" className="w-full h-9 pl-9 pr-3 rounded-lg border border-border bg-background text-[13px] focus:outline-none focus:border-emerald-600" />
          </div>
        </div>
        <ul className="divide-y divide-border">
          {list.map((m) => {
            const self = m.id === session?.user?.id;
            const editable = canManage && !self && m.role !== "OWNER";
            return (
              <li key={m.id} className="flex items-center gap-3 px-6 py-3.5">
                <span className="w-9 h-9 rounded-full overflow-hidden bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-[12px] font-semibold flex-shrink-0">
                  {m.image ? <img src={m.image} alt="" className="w-full h-full object-cover" /> : (m.name || m.email)[0].toUpperCase()}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-medium truncate">{m.name || m.email}{self && <span className="text-muted font-normal"> (you)</span>}</p>
                  <p className="text-[12px] text-muted truncate">{m.email}</p>
                </div>
                {editable ? (
                  <select value={m.role} onChange={(e) => changeRole(m.id, e.target.value)} className="h-8 px-2 rounded-lg border border-border bg-background text-[12px] capitalize focus:outline-none focus:border-emerald-600">
                    {roles.map((r) => <option key={r} value={r}>{r.toLowerCase()}</option>)}
                  </select>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[12px] text-muted capitalize">
                    {m.role === "OWNER" ? <Crown className="w-3.5 h-3.5" /> : m.role === "ADMIN" ? <Shield className="w-3.5 h-3.5" /> : null}
                    {m.role.toLowerCase()}
                  </span>
                )}
                {editable && (
                  <div className="flex gap-1">
                    {isOwner && <button onClick={() => setTransferTarget(m)} className="h-8 px-2.5 rounded-lg text-[12px] font-medium text-muted hover:bg-foreground/[0.06] hover:text-foreground transition-colors">Make owner</button>}
                    <button onClick={() => setRemoveTarget(m)} className="h-8 px-2.5 rounded-lg text-[12px] font-medium text-red-600 hover:bg-red-500/10 transition-colors">Remove</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-6 rounded-xl border border-red-500/30 p-6">
        <h2 className="text-[15px] font-semibold !tracking-normal !text-[15px] text-red-600">Danger zone</h2>
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-[13px] text-muted">{isOwner ? "Permanently delete this workspace and all of its data." : "Leave this workspace. You will lose access to its content."}</p>
          <button onClick={() => (isOwner ? setShowDelete(true) : setShowLeave(true))} className={`${btn} bg-red-600 hover:bg-red-700 text-white self-start`}>
            {isOwner ? "Delete workspace" : "Leave workspace"}
          </button>
        </div>
      </section>

      {removeTarget && (
        <Dialog title="Remove member" text={`${removeTarget.name || removeTarget.email} will lose access to ${workspace.name}.`} confirmLabel="Remove" danger busy={busy} onConfirm={remove} onClose={() => setRemoveTarget(null)} />
      )}
      {transferTarget && (
        <Dialog title="Transfer ownership" text={`${transferTarget.name || transferTarget.email} will become the owner and you will become an admin.`} confirmLabel="Transfer" busy={busy} onConfirm={transfer} onClose={() => setTransferTarget(null)} />
      )}
      {showLeave && (
        <Dialog title="Leave workspace" text={`You will no longer have access to ${workspace.name}.`} confirmLabel="Leave" danger busy={busy} onConfirm={leave} onClose={() => setShowLeave(false)} />
      )}
      {showDelete && (
        <Dialog title="Delete workspace" text={`This cannot be undone. Type "${workspace.name}" to confirm.`} confirmLabel="Delete" danger busy={busy || deleteConfirm !== workspace.name} onConfirm={destroy} onClose={() => { setShowDelete(false); setDeleteConfirm(""); }}>
          <input value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)} className="mt-4 w-full h-10 px-3 rounded-lg border border-border bg-background text-[14px] focus:outline-none focus:border-red-600" />
        </Dialog>
      )}
    </div>
  );
}
