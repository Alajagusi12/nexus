"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard, MessageSquare, FileText, CheckSquare, Users, Settings, LogOut,
  Search, TrendingUp, Calendar, PanelLeftClose, PanelLeftOpen, Plus, ChevronRight
} from "lucide-react";
import { CommandPalette } from "@/components/command-palette";
import { IncomingCallPopup } from "@/components/incoming-call";
import { NotificationBell } from "@/components/notification-bell";
import { ThemeToggle } from "@/components/theme-toggle";
import { WorkspaceSwitcher } from "@/components/workspace-switcher";

const groups = [
  {
    label: "Workspace",
    items: [
      { href: "/dashboard", icon: LayoutDashboard, label: "Overview", key: "d" },
      { href: "/dashboard/chat", icon: MessageSquare, label: "Chat", key: "c" },
      { href: "/dashboard/tasks", icon: CheckSquare, label: "Tasks", key: "t" },
      { href: "/dashboard/docs", icon: FileText, label: "Documents", key: "o" },
      { href: "/dashboard/calendar", icon: Calendar, label: "Calendar", key: "a" },
    ],
  },
  {
    label: "Insights",
    items: [
      { href: "/dashboard/team", icon: Users, label: "People", key: "m" },
      { href: "/dashboard/analytics", icon: TrendingUp, label: "Analytics", key: "n" },
    ],
  },
];

const allItems = groups.flatMap((g) => g.items);
const quickCreate = [
  { href: "/dashboard/chat", icon: MessageSquare, label: "New message" },
  { href: "/dashboard/tasks", icon: CheckSquare, label: "New task" },
  { href: "/dashboard/docs", icon: FileText, label: "New document" },
];

function isActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [userMenu, setUserMenu] = useState(false);
  const [createMenu, setCreateMenu] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const gPressed = useRef(false);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("nexus-sidebar") === "1");
    } catch {}
  }, []);

  function toggleSidebar() {
    setCollapsed((c) => {
      try {
        localStorage.setItem("nexus-sidebar", c ? "0" : "1");
      } catch {}
      return !c;
    });
  }

  useEffect(() => {
    let timer: number;
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent("open-command-palette"));
        return;
      }
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (gPressed.current) {
        gPressed.current = false;
        window.clearTimeout(timer);
        const target = allItems.find((i) => i.key === k);
        if (target) router.push(target.href);
      } else if (k === "g") {
        gPressed.current = true;
        timer = window.setTimeout(() => (gPressed.current = false), 900);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
    };
  }, [router]);

  useEffect(() => {
    if (status !== "authenticated") return;
    const ping = () => fetch("/api/presence/ping", { method: "POST" }).catch(() => {});
    ping();
    const id = window.setInterval(ping, 30000);
    return () => window.clearInterval(id);
  }, [status]);

  if (status === "loading" || !session) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-7 h-7 rounded-full border-2 border-emerald-600 border-t-transparent animate-spin" />
      </div>
    );
  }

  const user = session.user;
  const initials = user?.name?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "U";
  const current = allItems.find((i) => isActive(pathname, i.href));
  const pageTitle = current?.label || (pathname.includes("settings") ? "Settings" : pathname.includes("workspace") ? "Workspace" : "Nexus");

  return (
    <div className="h-screen bg-background text-foreground flex overflow-hidden">
      <aside className={`hidden md:flex flex-col flex-shrink-0 border-r border-border bg-card transition-[width] duration-200 ${collapsed ? "w-[68px]" : "w-64"}`}>
        <div className={`h-14 flex items-center border-b border-border ${collapsed ? "justify-center" : "px-4"}`}>
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-semibold">N</span>
            {!collapsed && <span className="text-[16px] font-semibold tracking-tight">Nexus</span>}
          </Link>
        </div>

        {!collapsed && <div className="p-3 border-b border-border"><WorkspaceSwitcher /></div>}

        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 space-y-6">
          {groups.map((g) => (
            <div key={g.label}>
              {!collapsed && <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">{g.label}</p>}
              <div className="space-y-0.5">
                {g.items.map((item) => {
                  const active = isActive(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={collapsed ? item.label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={`group flex items-center gap-3 h-9 rounded-lg text-[13.5px] font-medium transition-colors ${collapsed ? "justify-center" : "px-3"} ${
                        active ? "bg-emerald-600/10 text-emerald-700 dark:text-emerald-400" : "text-muted hover:bg-foreground/[0.05] hover:text-foreground"
                      }`}
                    >
                      <item.icon className="w-[17px] h-[17px] flex-shrink-0" />
                      {!collapsed && (
                        <>
                          <span className="flex-1">{item.label}</span>
                          <kbd className="opacity-0 group-hover:opacity-100 text-[10px] font-medium text-muted transition-opacity">G {item.key.toUpperCase()}</kbd>
                        </>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-border space-y-0.5">
          {[
            { href: "/dashboard/workspace", icon: Users, label: "Workspace" },
            { href: "/dashboard/settings", icon: Settings, label: "Settings" },
          ].map((l) => (
            <Link key={l.href} href={l.href} title={collapsed ? l.label : undefined} className={`flex items-center gap-3 h-9 rounded-lg text-[13.5px] font-medium transition-colors ${collapsed ? "justify-center" : "px-3"} ${isActive(pathname, l.href) ? "bg-emerald-600/10 text-emerald-700 dark:text-emerald-400" : "text-muted hover:bg-foreground/[0.05] hover:text-foreground"}`}>
              <l.icon className="w-[17px] h-[17px]" />
              {!collapsed && l.label}
            </Link>
          ))}
          <button onClick={toggleSidebar} className={`w-full flex items-center gap-3 h-9 rounded-lg text-[13.5px] font-medium text-muted hover:bg-foreground/[0.05] hover:text-foreground transition-colors ${collapsed ? "justify-center" : "px-3"}`}>
            {collapsed ? <PanelLeftOpen className="w-[17px] h-[17px]" /> : <PanelLeftClose className="w-[17px] h-[17px]" />}
            {!collapsed && "Collapse"}
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 border-b border-border bg-background px-4 md:px-6 flex items-center gap-4 flex-shrink-0 z-20">
          <Link href="/dashboard" className="md:hidden w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-semibold">N</Link>
          <div className="hidden md:flex items-center gap-2 text-[14px] min-w-0">
            <span className="text-muted">Nexus</span>
            <ChevronRight className="w-3.5 h-3.5 text-muted" />
            <span className="font-semibold truncate">{pageTitle}</span>
          </div>

          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("open-command-palette"))}
            className="hidden md:flex items-center gap-2.5 h-9 px-3 rounded-lg border border-border bg-card hover:bg-foreground/[0.04] text-[13px] text-muted w-72 mx-auto transition-colors"
          >
            <Search className="w-4 h-4" />
            <span className="flex-1 text-left">Search or jump to</span>
            <kbd className="text-[10px] font-medium px-1.5 py-0.5 rounded border border-border">Ctrl K</kbd>
          </button>

          <div className="flex-1 md:hidden" />

          <div className="flex items-center gap-1.5 md:gap-2">
            <div className="relative">
              <button onClick={() => setCreateMenu((o) => !o)} className="h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-medium flex items-center gap-1.5 transition-colors">
                <Plus className="w-4 h-4" /> <span className="hidden sm:inline">New</span>
              </button>
              {createMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setCreateMenu(false)} />
                  <div className="absolute right-0 top-full mt-2 w-52 rounded-xl border border-border bg-background shadow-xl z-50 p-1.5">
                    {quickCreate.map((q) => (
                      <Link key={q.label} href={q.href} onClick={() => setCreateMenu(false)} className="flex items-center gap-2.5 px-3 h-9 rounded-lg text-[13px] font-medium hover:bg-foreground/[0.05] transition-colors">
                        <q.icon className="w-4 h-4 text-muted" /> {q.label}
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </div>
            <ThemeToggle />
            <NotificationBell />
            <div className="relative">
              <button onClick={() => setUserMenu((o) => !o)} className="w-9 h-9 rounded-full overflow-hidden bg-emerald-600 text-white flex items-center justify-center text-[12px] font-semibold">
                {user?.image ? <img src={user.image} alt="" className="w-full h-full object-cover" /> : initials}
              </button>
              {userMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setUserMenu(false)} />
                  <div className="absolute right-0 top-full mt-2 w-64 rounded-xl border border-border bg-background shadow-xl z-50 overflow-hidden">
                    <div className="p-4 border-b border-border">
                      <p className="text-[14px] font-semibold truncate">{user?.name}</p>
                      <p className="text-[12px] text-muted truncate">{user?.email}</p>
                    </div>
                    <div className="p-1.5">
                      <Link href="/dashboard/settings" onClick={() => setUserMenu(false)} className="flex items-center gap-2.5 px-3 h-9 rounded-lg text-[13px] font-medium hover:bg-foreground/[0.05]">
                        <Settings className="w-4 h-4 text-muted" /> Settings
                      </Link>
                      <button onClick={() => signOut({ callbackUrl: "/" })} className="w-full flex items-center gap-2.5 px-3 h-9 rounded-lg text-[13px] font-medium text-red-600 hover:bg-red-500/10">
                        <LogOut className="w-4 h-4" /> Sign out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="dashboard-scroll flex-1 min-h-0 overflow-y-auto pb-20 md:pb-0">{children}</main>

        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-background border-t border-border pb-safe">
          <div className="flex h-16">
            {allItems.slice(0, 5).map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link key={item.href} href={item.href} className={`flex-1 flex flex-col items-center justify-center gap-1 text-[10px] font-medium ${active ? "text-emerald-600" : "text-muted"}`}>
                  <item.icon className="w-5 h-5" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>

      <CommandPalette />
      <IncomingCallPopup />
    </div>
  );
}
