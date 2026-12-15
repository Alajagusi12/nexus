"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useSession, signIn } from "next-auth/react";
import {
  MessageSquare, Video, FileText, CheckSquare, Users, BarChart3,
  ArrowRight, Check, Search, Hash, Calendar, Settings, LayoutDashboard, Play, Loader2
} from "lucide-react";

function Logo({ size = 32 }: { size?: number }) {
  return (
    <span
      style={{ width: size, height: size }}
      className="rounded-lg bg-emerald-600 text-white flex items-center justify-center font-semibold tracking-tight"
    >
      N
    </span>
  );
}

const features = [
  { icon: MessageSquare, title: "Team chat", desc: "Direct messages, group channels, threads, reactions and pinned messages in one fast inbox." },
  { icon: Video, title: "Video calls", desc: "Start a call from any conversation. No downloads, no meeting links to juggle." },
  { icon: FileText, title: "Documents", desc: "A clean rich-text editor with slash commands, autosave and Markdown or PDF export." },
  { icon: CheckSquare, title: "Task boards", desc: "Kanban boards with priorities, subtasks and comments. Turn any message into a task." },
  { icon: BarChart3, title: "Analytics", desc: "See task completion, message activity and team contribution without leaving the app." },
  { icon: Users, title: "Workspaces & roles", desc: "Separate workspaces with owner, admin, member and guest permissions." },
];

const columns = [
  { name: "To do", items: ["Finalize onboarding flow", "Review API rate limits"] },
  { name: "In progress", items: ["Redesign billing page", "Migrate notifications"] },
  { name: "Done", items: ["Publish release notes", "Fix invite link expiry"] },
];

function ProductPreview() {
  const nav = [LayoutDashboard, MessageSquare, FileText, CheckSquare, Calendar, Users];
  return (
    <div className="rounded-2xl border border-border bg-card shadow-[0_30px_80px_-30px_rgba(0,0,0,0.35)] overflow-hidden">
      <div className="h-10 border-b border-border flex items-center gap-1.5 px-4 bg-background">
        <span className="w-2.5 h-2.5 rounded-full bg-border" />
        <span className="w-2.5 h-2.5 rounded-full bg-border" />
        <span className="w-2.5 h-2.5 rounded-full bg-border" />
      </div>
      <div className="flex h-[360px] md:h-[440px]">
        <div className="hidden sm:flex w-14 border-r border-border bg-background flex-col items-center py-4 gap-2">
          <Logo size={28} />
          <div className="h-3" />
          {nav.map((Icon, i) => (
            <span key={i} className={`w-9 h-9 rounded-lg flex items-center justify-center ${i === 3 ? "bg-emerald-600/10 text-emerald-600" : "text-muted"}`}>
              <Icon className="w-[18px] h-[18px]" />
            </span>
          ))}
          <span className="mt-auto w-9 h-9 rounded-lg flex items-center justify-center text-muted"><Settings className="w-[18px] h-[18px]" /></span>
        </div>
        <div className="flex-1 min-w-0 flex flex-col">
          <div className="h-12 border-b border-border px-5 flex items-center justify-between bg-background">
            <p className="text-[14px] font-semibold">Product sprint</p>
            <span className="hidden md:flex items-center gap-2 text-[12px] text-muted border border-border rounded-lg px-3 py-1.5 w-48">
              <Search className="w-3.5 h-3.5" /> Search
            </span>
          </div>
          <div className="flex-1 grid grid-cols-3 gap-3 p-4 md:p-5 bg-card overflow-hidden">
            {columns.map((col) => (
              <div key={col.name} className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-3">{col.name}</p>
                <div className="space-y-2.5">
                  {col.items.map((t, i) => (
                    <div key={t} className="rounded-lg border border-border bg-background p-3">
                      <p className="text-[12px] md:text-[13px] font-medium leading-snug">{t}</p>
                      <div className="mt-3 flex items-center justify-between">
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${i === 0 ? "bg-emerald-600/10 text-emerald-600" : "bg-foreground/5 text-muted"}`}>
                          {i === 0 ? "High" : "Medium"}
                        </span>
                        <span className="w-5 h-5 rounded-full bg-foreground/10" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-border bg-background px-5 py-3 flex items-center gap-3">
            <Hash className="w-4 h-4 text-muted flex-shrink-0" />
            <p className="text-[12px] text-muted truncate">design-team · Amara: Updated the board, ready for review</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [demoLoading, setDemoLoading] = useState(false);

  async function startDemo() {
    setDemoLoading(true);
    try {
      const res = await fetch("/api/demo", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start the demo");
      const result = await signIn("credentials", { email: data.email, password: data.password, redirect: false });
      if (result?.error) throw new Error("Could not start the demo");
      router.push("/dashboard");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not start the demo");
      setDemoLoading(false);
    }
  }

  const cta = session ? "/dashboard" : "/register";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-50 bg-background/85 backdrop-blur border-b border-border">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <Logo />
            <span className="text-[17px] font-semibold tracking-tight">Nexus</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-[14px] text-muted">
            <Link href="#features" className="hover:text-foreground transition-colors">Features</Link>
            <Link href="#workspace" className="hover:text-foreground transition-colors">Workspace</Link>
          </nav>
          <div className="flex items-center gap-2">
            {session ? (
              <Link href="/dashboard" className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-medium flex items-center gap-2 transition-colors">
                Open workspace <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link href="/login" className="h-9 px-3 flex items-center text-[13px] font-medium text-muted hover:text-foreground transition-colors">Sign in</Link>
                <Link href="/register" className="h-9 px-4 rounded-lg bg-foreground text-background text-[13px] font-medium flex items-center hover:opacity-90 transition-opacity">Get started</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-5 pt-20 md:pt-28 pb-16">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="max-w-3xl mx-auto text-center">
          <p className="text-[13px] font-medium text-emerald-600 mb-5">Chat, tasks, documents and calls in one workspace</p>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-semibold leading-[1.08]">
            Where your team gets work done, together
          </h1>
          <p className="mt-6 text-[17px] text-muted leading-relaxed max-w-xl mx-auto">
            Nexus brings conversations, projects and knowledge into one calm, fast workspace, so nothing gets lost between tools.
          </p>
          <p className="mt-3 text-[13px] text-muted">No signup needed to explore. The live demo opens a private workspace with sample data.</p>
          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href={cta} className="h-11 px-6 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[14px] font-medium flex items-center gap-2 transition-colors">
              Start for free <ArrowRight className="w-4 h-4" />
            </Link>
            <button onClick={startDemo} disabled={demoLoading} className="h-11 px-6 rounded-lg border border-border hover:bg-foreground/[0.04] text-[14px] font-medium flex items-center gap-2 transition-colors disabled:opacity-60">
              {demoLoading ? <><Loader2 className="w-4 h-4 animate-spin" /> Preparing demo</> : <><Play className="w-4 h-4" /> Try live demo</>}
            </button>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 }} className="mt-16 max-w-5xl mx-auto">
          <ProductPreview />
        </motion.div>
      </section>

      <section id="features" className="border-t border-border">
        <div className="max-w-6xl mx-auto px-5 py-24">
          <div className="max-w-2xl mb-14">
            <h2 className="text-3xl md:text-4xl font-semibold">Everything your team needs, nothing it doesn&apos;t</h2>
            <p className="mt-4 text-muted text-[16px] leading-relaxed">Replace a stack of separate apps with one workspace built for focus.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-border border border-border rounded-2xl overflow-hidden">
            {features.map((f) => (
              <div key={f.title} className="bg-background p-7">
                <span className="w-10 h-10 rounded-lg bg-emerald-600/10 text-emerald-600 flex items-center justify-center mb-5">
                  <f.icon className="w-5 h-5" />
                </span>
                <h3 className="text-[16px] font-semibold mb-2">{f.title}</h3>
                <p className="text-[14px] text-muted leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="workspace" className="border-t border-border bg-card">
        <div className="max-w-6xl mx-auto px-5 py-24 grid md:grid-cols-2 gap-14 items-center">
          <div>
            <h2 className="text-3xl md:text-4xl font-semibold">Built for how teams actually work</h2>
            <p className="mt-4 text-muted text-[16px] leading-relaxed">Real-time sync keeps everyone on the same page, with permissions that keep the right people in the right rooms.</p>
          </div>
          <ul className="space-y-4">
            {["Live typing, presence and instant message delivery", "Role-based access for owners, admins, members and guests", "Light and dark themes with a global command palette", "Push notifications that respect your focus"].map((t) => (
              <li key={t} className="flex items-start gap-3 text-[15px]">
                <span className="mt-0.5 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center flex-shrink-0"><Check className="w-3 h-3" /></span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-border">
        <div className="max-w-6xl mx-auto px-5 py-24 text-center">
          <h2 className="text-3xl md:text-4xl font-semibold max-w-2xl mx-auto">Bring your team into one workspace</h2>
          <p className="mt-4 text-muted text-[16px]">Free to start. Set up in under a minute.</p>
          <Link href={cta} className="mt-8 inline-flex h-11 px-6 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[14px] font-medium items-center gap-2 transition-colors">
            Create your workspace <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="max-w-6xl mx-auto px-5 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-muted">
          <div className="flex items-center gap-2.5 text-foreground"><Logo size={24} /><span className="font-semibold">Nexus</span></div>
          <p>© {new Date().getFullYear()} Nexus. Built by Teslim.</p>
        </div>
      </footer>
    </div>
  );
}
