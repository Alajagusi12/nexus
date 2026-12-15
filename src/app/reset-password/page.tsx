"use client";

import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, Loader2, Check, AlertCircle } from "lucide-react";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 6) return setError("Password must be at least 6 characters");
    if (password !== confirm) return setError("Passwords don't match");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong");
        setLoading(false);
        return;
      }
      setSuccess(true);
      setTimeout(() => router.push("/login"), 2500);
    } catch {
      setError("Something went wrong");
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div>
        <h1 className="text-2xl font-semibold">Invalid link</h1>
        <p className="mt-2 text-[14px] text-muted">This password reset link is missing or invalid.</p>
        <Link href="/forgot-password" className="mt-6 inline-block text-[14px] font-medium text-emerald-600 hover:text-emerald-700">Request a new link</Link>
      </div>
    );
  }

  if (success) {
    return (
      <div>
        <span className="w-11 h-11 rounded-full bg-emerald-600/10 text-emerald-600 flex items-center justify-center mb-5"><Check className="w-5 h-5" /></span>
        <h1 className="text-2xl font-semibold">Password updated</h1>
        <p className="mt-2 text-[14px] text-muted">Redirecting you to sign in.</p>
      </div>
    );
  }

  const field = "w-full h-11 pl-10 pr-4 rounded-lg border border-border bg-background text-[14px] placeholder:text-muted focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 transition";

  return (
    <div>
      <h1 className="text-2xl font-semibold">Set a new password</h1>
      <p className="mt-2 text-[14px] text-muted">Choose a strong password you haven&apos;t used before.</p>
      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        {[
          { label: "New password", value: password, set: setPassword, ph: "At least 6 characters" },
          { label: "Confirm password", value: confirm, set: setConfirm, ph: "Repeat your password" },
        ].map((f) => (
          <div key={f.label}>
            <label className="block text-[13px] font-medium mb-2">{f.label}</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
              <input type="password" required value={f.value} onChange={(e) => f.set(e.target.value)} placeholder={f.ph} className={field} />
            </div>
          </div>
        ))}
        {error && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 text-red-600 px-3.5 py-3 text-[13px] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
          </div>
        )}
        <button type="submit" disabled={loading} className="w-full h-11 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-[14px] transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Updating</> : "Update password"}
        </button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-[380px]">
        <Suspense fallback={<Loader2 className="w-6 h-6 animate-spin text-muted mx-auto" />}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </main>
  );
}
