"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, User, Eye, EyeOff, Loader2, ArrowRight, AlertCircle, Check } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const p = form.password;
  const strength = !p ? 0 : [p.length >= 6, p.length >= 10, /[A-Z]/.test(p), /[0-9]/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length;
  const labels = ["", "Very weak", "Weak", "Fair", "Good", "Strong"];
  const colors = ["", "bg-red-500", "bg-orange-500", "bg-yellow-500", "bg-emerald-500", "bg-emerald-600"];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong");
        setLoading(false);
        return;
      }
      router.push("/login");
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  const points = ["Free to start, no credit card", "Invite your team in seconds", "Chat, tasks and documents in one place"];
  const inputClass = "w-full h-11 pl-10 rounded-lg border border-border bg-background text-[14px] placeholder:text-muted focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 transition";

  return (
    <main className="min-h-screen bg-background flex">
      <div className="hidden lg:flex lg:w-[46%] bg-zinc-950 text-white flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] [background-size:44px_44px]" />
        <Link href="/" className="relative flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-lg bg-emerald-600 flex items-center justify-center font-semibold">N</span>
          <span className="text-[18px] font-semibold tracking-tight">Nexus</span>
        </Link>
        <div className="relative max-w-md">
          <h1 className="text-4xl font-semibold leading-[1.1] !text-white">Create your team&apos;s workspace</h1>
          <p className="mt-4 text-zinc-400 text-[15px] leading-relaxed">Everything your team needs to communicate and ship, in one place.</p>
          <ul className="mt-8 space-y-3.5">
            {points.map((t) => (
              <li key={t} className="flex items-center gap-3 text-[14px] text-zinc-300">
                <span className="w-5 h-5 rounded-full bg-emerald-600/20 text-emerald-400 flex items-center justify-center flex-shrink-0"><Check className="w-3 h-3" /></span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-[12px] text-zinc-500">© {new Date().getFullYear()} Nexus</p>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-[380px]">
          <Link href="/" className="lg:hidden flex items-center gap-2.5 mb-10">
            <span className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-semibold">N</span>
            <span className="text-[17px] font-semibold tracking-tight">Nexus</span>
          </Link>
          <h2 className="text-2xl font-semibold">Create your account</h2>
          <p className="mt-1.5 text-muted text-[14px]">Get started in under a minute.</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label className="block text-[13px] font-medium mb-2">Full name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`${inputClass} pr-4`} placeholder="Your full name" />
              </div>
            </div>
            <div>
              <label className="block text-[13px] font-medium mb-2">Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={`${inputClass} pr-4`} placeholder="you@company.com" />
              </div>
            </div>
            <div>
              <label className="block text-[13px] font-medium mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                <input type={showPassword ? "text" : "password"} required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={`${inputClass} pr-11`} placeholder="At least 6 characters" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-foreground transition-colors" aria-label="Toggle password visibility">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {p && (
                <div className="mt-2.5">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <span key={i} className={`h-1 flex-1 rounded-full ${i <= strength ? colors[strength] : "bg-foreground/10"}`} />
                    ))}
                  </div>
                  <p className="mt-1.5 text-[12px] text-muted">{labels[strength]}</p>
                </div>
              )}
            </div>

            {error && (
              <div className="rounded-lg border border-red-500/20 bg-red-500/10 text-red-600 px-3.5 py-3 text-[13px] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="w-full h-11 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-[14px] transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2">
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating account</> : <>Create account <ArrowRight className="w-4 h-4" /></>}
            </button>
          </form>

          <p className="mt-8 text-center text-[13px] text-muted">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-emerald-600 hover:text-emerald-700">Sign in</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
