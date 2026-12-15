"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, Loader2, ArrowLeft, Check, AlertCircle } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [resetLink, setResetLink] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong");
        return;
      }
      setSent(true);
      if (data.resetLink) setResetLink(data.resetLink);
    } catch {
      setError("Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-[380px]">
        <Link href="/login" className="inline-flex items-center gap-2 text-[13px] text-muted hover:text-foreground transition-colors mb-10">
          <ArrowLeft className="w-4 h-4" /> Back to sign in
        </Link>

        {sent ? (
          <div>
            <span className="w-11 h-11 rounded-full bg-emerald-600/10 text-emerald-600 flex items-center justify-center mb-5"><Check className="w-5 h-5" /></span>
            <h1 className="text-2xl font-semibold">Check your email</h1>
            <p className="mt-2 text-[14px] text-muted leading-relaxed">If an account exists for {email}, a reset link is on its way.</p>
            {resetLink && (
              <Link href={resetLink} className="mt-6 flex h-11 items-center justify-center rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[14px] font-medium transition-colors">
                Reset password now
              </Link>
            )}
          </div>
        ) : (
          <div>
            <h1 className="text-2xl font-semibold">Forgot your password?</h1>
            <p className="mt-2 text-[14px] text-muted">Enter your email and we&apos;ll send you a reset link.</p>
            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div>
                <label className="block text-[13px] font-medium mb-2">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className="w-full h-11 pl-10 pr-4 rounded-lg border border-border bg-background text-[14px] placeholder:text-muted focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 transition" />
                </div>
              </div>
              {error && (
                <div className="rounded-lg border border-red-500/20 bg-red-500/10 text-red-600 px-3.5 py-3 text-[13px] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
                </div>
              )}
              <button type="submit" disabled={loading} className="w-full h-11 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-[14px] transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending</> : "Send reset link"}
              </button>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}
