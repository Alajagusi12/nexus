import Link from "next/link";
import { ArrowLeft, LayoutDashboard } from "lucide-react";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="text-center max-w-md">
        <p className="text-[13px] font-semibold text-emerald-600">404</p>
        <h1 className="mt-3 text-3xl md:text-4xl font-semibold">Page not found</h1>
        <p className="mt-3 text-[15px] text-muted">The page you are looking for doesn&apos;t exist or has been moved.</p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/dashboard" className="h-10 px-5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[14px] font-medium flex items-center justify-center gap-2 transition-colors">
            <LayoutDashboard className="w-4 h-4" /> Go to dashboard
          </Link>
          <Link href="/" className="h-10 px-5 rounded-lg border border-border hover:bg-foreground/[0.04] text-[14px] font-medium flex items-center justify-center gap-2 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
