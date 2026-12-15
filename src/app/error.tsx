"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, LayoutDashboard } from "lucide-react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="text-center max-w-md">
        <span className="w-12 h-12 rounded-xl bg-red-500/10 text-red-600 flex items-center justify-center mx-auto mb-5"><AlertTriangle className="w-6 h-6" /></span>
        <h1 className="text-2xl md:text-3xl font-semibold">Something went wrong</h1>
        <p className="mt-3 text-[15px] text-muted">An unexpected error occurred. You can try again or head back to your dashboard.</p>
        {error.digest && <p className="mt-3 text-[12px] text-muted font-mono">Reference: {error.digest}</p>}
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <button onClick={() => reset()} className="h-10 px-5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[14px] font-medium flex items-center justify-center gap-2 transition-colors">
            <RefreshCw className="w-4 h-4" /> Try again
          </button>
          <Link href="/dashboard" className="h-10 px-5 rounded-lg border border-border hover:bg-foreground/[0.04] text-[14px] font-medium flex items-center justify-center gap-2 transition-colors">
            <LayoutDashboard className="w-4 h-4" /> Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
