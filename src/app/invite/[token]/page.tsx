"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Building2, Users, Loader2, AlertCircle, ArrowRight } from "lucide-react";

type InviteData = { workspace: { id: string; name: string; memberCount: number }; invitedBy: string; role: string };

export default function AcceptInvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const router = useRouter();
  const { status } = useSession();
  const [invite, setInvite] = useState<InviteData | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/invites/${token}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => (d.error ? setError(d.error) : setInvite(d)))
      .catch(() => setError("Failed to load invite"))
      .finally(() => setLoading(false));
  }, [token]);

  async function accept() {
    if (status !== "authenticated") {
      router.push(`/register?next=/invite/${token}`);
      return;
    }
    setAccepting(true);
    try {
      const res = await fetch(`/api/invites/${token}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to accept");
        setAccepting(false);
        return;
      }
      await fetch("/api/workspaces/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId: data.workspaceId }),
      });
      window.location.href = "/dashboard";
    } catch {
      setError("Failed to accept invite");
      setAccepting(false);
    }
  }

  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-[400px]">
        <Link href="/" className="flex items-center gap-2.5 justify-center mb-8">
          <span className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-semibold">N</span>
          <span className="text-[17px] font-semibold tracking-tight">Nexus</span>
        </Link>
        <div className="rounded-2xl border border-border bg-card p-8 text-center">
          {loading ? (
            <Loader2 className="w-6 h-6 animate-spin text-muted mx-auto" />
          ) : error && !invite ? (
            <>
              <span className="w-12 h-12 rounded-full bg-red-500/10 text-red-600 flex items-center justify-center mx-auto mb-4"><AlertCircle className="w-5 h-5" /></span>
              <h1 className="text-xl font-semibold">Invite unavailable</h1>
              <p className="mt-2 text-[14px] text-muted">{error}</p>
              <Link href="/" className="mt-6 inline-block text-[14px] font-medium text-emerald-600 hover:text-emerald-700">Go to home</Link>
            </>
          ) : invite ? (
            <>
              <span className="w-12 h-12 rounded-xl bg-emerald-600/10 text-emerald-600 flex items-center justify-center mx-auto mb-4"><Building2 className="w-6 h-6" /></span>
              <p className="text-[13px] text-muted">{invite.invitedBy} invited you to join</p>
              <h1 className="mt-1 text-2xl font-semibold">{invite.workspace.name}</h1>
              <p className="mt-3 inline-flex items-center gap-1.5 text-[13px] text-muted">
                <Users className="w-4 h-4" /> {invite.workspace.memberCount} {invite.workspace.memberCount === 1 ? "member" : "members"} · joining as {invite.role.toLowerCase()}
              </p>
              {error && <p className="mt-4 text-[13px] text-red-600">{error}</p>}
              <button onClick={accept} disabled={accepting} className="mt-6 w-full h-11 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[14px] font-medium transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                {accepting ? <><Loader2 className="w-4 h-4 animate-spin" /> Joining</> : <>{status === "authenticated" ? "Accept invite" : "Sign up to join"} <ArrowRight className="w-4 h-4" /></>}
              </button>
              {status !== "authenticated" && (
                <p className="mt-4 text-[13px] text-muted">
                  Already have an account? <Link href="/login" className="font-medium text-emerald-600 hover:text-emerald-700">Sign in</Link>
                </p>
              )}
            </>
          ) : null}
        </div>
      </div>
    </main>
  );
}
