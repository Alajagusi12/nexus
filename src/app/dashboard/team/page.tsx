"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { Search, Loader2, X, UserPlus, Copy, Check, Crown, Shield, MessageSquare } from "lucide-react";
import { parseSkills } from "@/lib/skills";

type Member = {
  id: string; name: string | null; email: string; image: string | null; skills: string | null;
  lastSeenAt: string | null; role: string; joinedAt: string;
};

const initials = (n: string | null, e: string) => (n ? n.split(" ").map((p) => p[0]).slice(0, 2).join("") : e[0]).toUpperCase();
const online = (d: string | null) => !!d && Date.now() - new Date(d).getTime() < 120000;

function lastSeen(d: string | null) {
  if (!d) return "Offline";
  const mins = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
  if (mins < 2) return "Online";
  if (mins < 60) return `Active ${mins}m ago`;
  if (mins < 1440) return `Active ${Math.floor(mins / 60)}h ago`;
  return `Active ${Math.floor(mins / 1440)}d ago`;
}

function Avatar({ m, size = 44 }: { m: Member; size?: number }) {
  return (
    <span style={{ width: size, height: size }} className="relative rounded-full bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-[13px] font-semibold flex-shrink-0">
      <span className="w-full h-full rounded-full overflow-hidden flex items-center justify-center">
        {m.image ? <img src={m.image} alt="" className="w-full h-full object-cover" /> : initials(m.name, m.email)}
      </span>
      {online(m.lastSeenAt) && <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-card" />}
    </span>
  );
}

function Role({ role }: { role: string }) {
  if (role !== "OWNER" && role !== "ADMIN") return null;
  const Icon = role === "OWNER" ? Crown : Shield;
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-foreground/5 text-muted">
      <Icon className="w-3 h-3" /> {role.toLowerCase()}
    </span>
  );
}

async function currentWorkspaceId() {
  const r = await fetch("/api/workspaces", { cache: "no-store" });
  return (await r.json()).currentId as string | undefined;
}

export default function TeamPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [skill, setSkill] = useState<string | null>(null);
  const [selected, setSelected] = useState<Member | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const id = await currentWorkspaceId();
        if (id) {
          const r = await fetch(`/api/workspaces/${id}/members`, { cache: "no-store" });
          const d = await r.json();
          setMembers(Array.isArray(d) ? d : []);
        }
      } catch {
        setMembers([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const allSkills = useMemo(() => Array.from(new Set(members.flatMap((m) => parseSkills(m.skills)))).sort(), [members]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members
      .filter((m) => !q || m.name?.toLowerCase().includes(q) || m.email.toLowerCase().includes(q))
      .filter((m) => !skill || parseSkills(m.skills).includes(skill))
      .sort((a, b) => Number(online(b.lastSeenAt)) - Number(online(a.lastSeenAt)));
  }, [members, query, skill]);

  const onlineCount = members.filter((m) => online(m.lastSeenAt)).length;

  async function createInvite() {
    setInviteOpen(true);
    setInviteLoading(true);
    setInviteError("");
    setInviteLink(null);
    try {
      const id = await currentWorkspaceId();
      if (!id) return setInviteError("No workspace found");
      const res = await fetch(`/api/workspaces/${id}/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "MEMBER" }),
      });
      const data = await res.json();
      if (!res.ok) return setInviteError(data.error || "Failed to create invite");
      setInviteLink(`${window.location.origin}/invite/${data.token}`);
    } catch {
      setInviteError("Failed to create invite");
    } finally {
      setInviteLoading(false);
    }
  }

  async function copy() {
    if (!inviteLink) return;
    await navigator.clipboard.writeText(inviteLink).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) {
    return <div className="h-full min-h-[400px] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted" /></div>;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold">People</h1>
          <p className="mt-1.5 text-[14px] text-muted">{members.length} {members.length === 1 ? "member" : "members"}, {onlineCount} online now</p>
        </div>
        <button onClick={createInvite} className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-medium flex items-center gap-2 transition-colors self-start sm:self-auto">
          <UserPlus className="w-4 h-4" /> Invite people
        </button>
      </div>

      <div className="mt-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or email" className="w-full h-10 pl-10 pr-4 rounded-lg border border-border bg-card text-[14px] focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 transition" />
        </div>
        {allSkills.length > 0 && (
          <select value={skill || ""} onChange={(e) => setSkill(e.target.value || null)} className="h-10 px-3 rounded-lg border border-border bg-card text-[14px] focus:outline-none focus:border-emerald-600">
            <option value="">All skills</option>
            {allSkills.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        )}
      </div>

      {list.length === 0 ? (
        <p className="py-20 text-center text-[14px] text-muted">No people match your search.</p>
      ) : (
        <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map((m) => {
            const skills = parseSkills(m.skills);
            return (
              <button key={m.id} onClick={() => setSelected(m)} className="text-left rounded-xl border border-border bg-card p-5 hover:border-emerald-600/40 transition-colors">
                <div className="flex items-center gap-3">
                  <Avatar m={m} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold truncate">{m.name || m.email}</p>
                    <p className="text-[12px] text-muted truncate">{m.email}</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className={`text-[12px] ${online(m.lastSeenAt) ? "text-emerald-600 font-medium" : "text-muted"}`}>{lastSeen(m.lastSeenAt)}</span>
                  <Role role={m.role} />
                </div>
                {skills.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {skills.slice(0, 3).map((s) => <span key={s} className="text-[11px] px-2 py-0.5 rounded-md bg-foreground/5 text-muted">{s}</span>)}
                    {skills.length > 3 && <span className="text-[11px] px-1 py-0.5 text-muted">+{skills.length - 3}</span>}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSelected(null)} />
          <aside className="relative w-full max-w-sm bg-background border-l border-border h-full overflow-y-auto p-6">
            <button onClick={() => setSelected(null)} className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-foreground/[0.06] flex items-center justify-center" aria-label="Close"><X className="w-4 h-4" /></button>
            <div className="flex flex-col items-center text-center pt-6">
              <Avatar m={selected} size={80} />
              <h2 className="mt-4 text-xl font-semibold">{selected.name || selected.email}</h2>
              <p className="text-[13px] text-muted">{selected.email}</p>
              <div className="mt-3 flex items-center gap-2"><Role role={selected.role} /><span className="text-[12px] text-muted">{lastSeen(selected.lastSeenAt)}</span></div>
            </div>
            <dl className="mt-8 space-y-4 text-[13px]">
              <div className="flex justify-between"><dt className="text-muted">Role</dt><dd className="font-medium capitalize">{selected.role.toLowerCase()}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Joined</dt><dd className="font-medium">{new Date(selected.joinedAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</dd></div>
            </dl>
            {parseSkills(selected.skills).length > 0 && (
              <div className="mt-6">
                <p className="text-[12px] font-semibold uppercase tracking-wider text-muted mb-2">Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {parseSkills(selected.skills).map((s) => <span key={s} className="text-[12px] px-2 py-1 rounded-md bg-foreground/5">{s}</span>)}
                </div>
              </div>
            )}
            <Link href="/dashboard/chat" className="mt-8 h-10 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[14px] font-medium flex items-center justify-center gap-2 transition-colors">
              <MessageSquare className="w-4 h-4" /> Send message
            </Link>
          </aside>
        </div>
      )}

      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setInviteOpen(false)} />
          <div className="relative w-full max-w-md rounded-2xl border border-border bg-background p-6">
            <button onClick={() => setInviteOpen(false)} className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-foreground/[0.06] flex items-center justify-center" aria-label="Close"><X className="w-4 h-4" /></button>
            <h2 className="text-lg font-semibold !tracking-normal !text-[18px]">Invite people</h2>
            <p className="mt-1 text-[13px] text-muted">Share this link. Anyone with it can join as a member.</p>
            <div className="mt-5">
              {inviteLoading ? (
                <div className="py-6 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-muted" /></div>
              ) : inviteError ? (
                <p className="text-[13px] text-red-600">{inviteError}</p>
              ) : inviteLink ? (
                <div className="flex gap-2">
                  <input readOnly value={inviteLink} className="flex-1 min-w-0 h-10 px-3 rounded-lg border border-border bg-card text-[13px]" onFocus={(e) => e.target.select()} />
                  <button onClick={copy} className="h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-medium flex items-center gap-1.5 transition-colors">
                    {copied ? <><Check className="w-4 h-4" /> Copied</> : <><Copy className="w-4 h-4" /> Copy</>}
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
