"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { signOut } from "next-auth/react";
import { Search, MessageSquare, Loader2, Settings, LogOut, CheckSquare, Users, LayoutDashboard, FileText, Calendar, TrendingUp, Building2 } from "lucide-react";

type Results = {
  users: { id: string; name: string | null; email: string; image: string | null }[];
  tasks: { id: string; title: string; status: string }[];
  conversations: { id: string; name: string | null; isGroup: boolean }[];
};

const empty: Results = { users: [], tasks: [], conversations: [] };

const pages = [
  { path: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { path: "/dashboard/chat", label: "Chat", icon: MessageSquare },
  { path: "/dashboard/tasks", label: "Tasks", icon: CheckSquare },
  { path: "/dashboard/docs", label: "Documents", icon: FileText },
  { path: "/dashboard/calendar", label: "Calendar", icon: Calendar },
  { path: "/dashboard/team", label: "People", icon: Users },
  { path: "/dashboard/analytics", label: "Analytics", icon: TrendingUp },
  { path: "/dashboard/workspace", label: "Workspace", icon: Building2 },
  { path: "/dashboard/settings", label: "Settings", icon: Settings },
];

function Item({ children, onSelect, value }: { children: React.ReactNode; onSelect: () => void; value?: string }) {
  return (
    <Command.Item value={value} onSelect={onSelect} className="flex items-center gap-3 px-3 h-10 rounded-lg cursor-pointer text-[13.5px] data-[selected=true]:bg-foreground/[0.07]">
      {children}
    </Command.Item>
  );
}

const groupClass = "[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted";

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<Results>(empty);
  const [searching, setSearching] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function close() {
    setOpen(false);
    setSearch("");
    setResults(empty);
  }

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("open-command-palette", onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("open-command-palette", onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    if (!search) {
      setResults(empty);
      setSearching(false);
      return;
    }
    setSearching(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      fetch(`/api/users/search?q=${encodeURIComponent(search)}`, { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => setResults({ users: d.users || [], tasks: d.tasks || [], conversations: d.conversations || [] }))
        .catch(() => setResults(empty))
        .finally(() => setSearching(false));
    }, 250);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [search, open]);

  async function startChat(userId: string) {
    try {
      const res = await fetch("/api/conversations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ otherUserIds: [userId] }) });
      const data = await res.json();
      if (data.id) {
        close();
        router.push("/dashboard/chat");
        router.refresh();
      }
    } catch {}
  }

  function go(path: string) {
    close();
    router.push(path);
  }

  if (!open) return null;

  const hasResults = results.users.length + results.tasks.length + results.conversations.length > 0;

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 flex items-start justify-center pt-[14vh] px-4" onClick={close}>
      <div className="w-full max-w-xl rounded-2xl border border-border bg-background shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <Command shouldFilter={false} className="text-foreground">
          <div className="flex items-center gap-3 px-4 h-14 border-b border-border">
            <Search className="w-4 h-4 text-muted flex-shrink-0" />
            <Command.Input autoFocus value={search} onValueChange={setSearch} placeholder="Search people, tasks and chats, or jump to a page" className="flex-1 bg-transparent text-[14px] placeholder:text-muted focus:outline-none" />
            <kbd className="px-1.5 py-0.5 text-[10px] font-medium rounded border border-border text-muted">ESC</kbd>
          </div>
          <Command.List className="max-h-[22rem] overflow-y-auto p-2">
            {!search ? (
              <>
                <Command.Group heading="Go to" className={groupClass}>
                  {pages.map((p) => (
                    <Item key={p.path} value={p.label} onSelect={() => go(p.path)}>
                      <p.icon className="w-4 h-4 text-muted" /> {p.label}
                    </Item>
                  ))}
                </Command.Group>
                <Command.Group heading="Account" className={groupClass}>
                  <Item value="sign out" onSelect={() => signOut({ callbackUrl: "/" })}>
                    <LogOut className="w-4 h-4 text-red-600" /> <span className="text-red-600">Sign out</span>
                  </Item>
                </Command.Group>
              </>
            ) : searching ? (
              <div className="flex justify-center py-10"><Loader2 className="w-5 h-5 animate-spin text-muted" /></div>
            ) : !hasResults ? (
              <p className="py-10 text-center text-[13px] text-muted">No results for &quot;{search}&quot;</p>
            ) : (
              <>
                {results.users.length > 0 && (
                  <Command.Group heading="People" className={groupClass}>
                    {results.users.map((u) => (
                      <Item key={u.id} value={`user-${u.id}`} onSelect={() => startChat(u.id)}>
                        <span className="w-6 h-6 rounded-full overflow-hidden bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-[10px] font-semibold flex-shrink-0">
                          {u.image ? <img src={u.image} alt="" className="w-full h-full object-cover" /> : (u.name || u.email)[0].toUpperCase()}
                        </span>
                        <span className="flex-1 min-w-0 truncate">{u.name || u.email}</span>
                        <MessageSquare className="w-4 h-4 text-muted" />
                      </Item>
                    ))}
                  </Command.Group>
                )}
                {results.conversations.length > 0 && (
                  <Command.Group heading="Conversations" className={groupClass}>
                    {results.conversations.map((c) => (
                      <Item key={c.id} value={`chat-${c.id}`} onSelect={() => go("/dashboard/chat")}>
                        {c.isGroup ? <Users className="w-4 h-4 text-muted" /> : <MessageSquare className="w-4 h-4 text-muted" />}
                        <span className="flex-1 truncate">{c.name || "Conversation"}</span>
                      </Item>
                    ))}
                  </Command.Group>
                )}
                {results.tasks.length > 0 && (
                  <Command.Group heading="Tasks" className={groupClass}>
                    {results.tasks.map((t) => (
                      <Item key={t.id} value={`task-${t.id}`} onSelect={() => go("/dashboard/tasks")}>
                        <CheckSquare className="w-4 h-4 text-muted" />
                        <span className="flex-1 truncate">{t.title}</span>
                        <span className="text-[10px] text-muted uppercase">{t.status.replace("_", " ")}</span>
                      </Item>
                    ))}
                  </Command.Group>
                )}
              </>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
