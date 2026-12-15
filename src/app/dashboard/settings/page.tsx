"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { usePush } from "@/lib/use-push";
import { Loader2, Upload, Trash2, Bell, BellOff, Check, AlertCircle } from "lucide-react";
import { SkillPicker } from "@/components/skill-picker";
import { parseSkills } from "@/lib/skills";

const input = "w-full h-10 px-3 rounded-lg border border-border bg-background text-[14px] placeholder:text-muted focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 transition";
const primary = "h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-medium transition-colors disabled:opacity-60 flex items-center gap-2";

function Section({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <section className="grid md:grid-cols-3 gap-6 py-8 border-b border-border last:border-0">
      <div>
        <h2 className="text-[15px] font-semibold !tracking-normal !text-[15px]">{title}</h2>
        <p className="mt-1 text-[13px] text-muted leading-relaxed">{desc}</p>
      </div>
      <div className="md:col-span-2">{children}</div>
    </section>
  );
}

function Notice({ ok, text }: { ok: boolean; text: string }) {
  if (!text) return null;
  return (
    <p className={`text-[13px] flex items-center gap-1.5 ${ok ? "text-emerald-600" : "text-red-600"}`}>
      {ok ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />} {text}
    </p>
  );
}

export default function SettingsPage() {
  const { update } = useSession();
  const push = usePush();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ ok: true, text: "" });
  const [form, setForm] = useState({ name: "", bio: "", image: "" });
  const [skills, setSkills] = useState<string[]>([]);
  const [skillsMsg, setSkillsMsg] = useState("");
  const [savingSkills, setSavingSkills] = useState(false);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [pwMsg, setPwMsg] = useState({ ok: true, text: "" });
  const [changingPw, setChangingPw] = useState(false);

  function flash(set: (m: { ok: boolean; text: string }) => void, ok: boolean, text: string) {
    set({ ok, text });
    setTimeout(() => set({ ok, text: "" }), 3500);
  }

  const patch = (body: object) =>
    fetch("/api/users/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

  useEffect(() => {
    fetch("/api/users/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setForm({ name: d.name || "", bio: d.bio || "", image: d.image || "" });
        setSkills(parseSkills(d.skills));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function uploadAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return flash(setMsg, false, "Image too large. Max 5MB.");
    if (!file.type.startsWith("image/")) return flash(setMsg, false, "Please select an image file.");
    try {
      const { uploadFile } = await import("@/lib/storage");
      const result = await uploadFile(file, "avatars", "user-avatars");
      if (result.error) return flash(setMsg, false, "Upload failed: " + result.error);
      setForm((f) => ({ ...f, image: result.url }));
      const res = await patch({ image: result.url });
      if (res.ok) {
        flash(setMsg, true, "Photo updated");
        update();
      }
    } catch {
      flash(setMsg, false, "Failed to upload photo");
    }
  }

  async function removeAvatar() {
    setForm((f) => ({ ...f, image: "" }));
    await patch({ image: "" }).catch(() => {});
    flash(setMsg, true, "Photo removed");
    update();
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await patch(form);
      if (!res.ok) return flash(setMsg, false, "Failed to save");
      flash(setMsg, true, "Profile saved");
      update();
    } catch {
      flash(setMsg, false, "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function saveSkills() {
    setSavingSkills(true);
    try {
      const res = await patch({ skills });
      setSkillsMsg(res.ok ? "Skills saved" : "Failed to save skills");
    } catch {
      setSkillsMsg("Something went wrong");
    } finally {
      setSavingSkills(false);
      setTimeout(() => setSkillsMsg(""), 3500);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setChangingPw(true);
    try {
      const res = await fetch("/api/users/me/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(pw) });
      const data = await res.json();
      if (!res.ok) return flash(setPwMsg, false, data.error || "Failed");
      setPw({ currentPassword: "", newPassword: "" });
      flash(setPwMsg, true, "Password changed");
    } catch {
      flash(setPwMsg, false, "Something went wrong");
    } finally {
      setChangingPw(false);
    }
  }

  if (loading) {
    return <div className="h-full min-h-[400px] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted" /></div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-8">
      <h1 className="text-2xl md:text-3xl font-semibold">Settings</h1>
      <p className="mt-1.5 text-[14px] text-muted">Manage your profile, security and notifications.</p>

      <div className="mt-6">
        <Section title="Profile" desc="Your name, photo and bio are visible to your teammates.">
          <form onSubmit={saveProfile} className="space-y-5">
            <div className="flex items-center gap-4">
              <span className="w-16 h-16 rounded-full overflow-hidden bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-xl font-semibold">
                {form.image ? <img src={form.image} alt="" className="w-full h-full object-cover" /> : form.name?.[0]?.toUpperCase() || "?"}
              </span>
              <div className="flex gap-2">
                <label className="h-9 px-3 rounded-lg border border-border hover:bg-foreground/[0.04] text-[13px] font-medium flex items-center gap-2 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4" /> Upload
                  <input type="file" accept="image/*" className="hidden" onChange={uploadAvatar} />
                </label>
                {form.image && (
                  <button type="button" onClick={removeAvatar} className="h-9 px-3 rounded-lg border border-border text-red-600 hover:bg-red-500/10 text-[13px] font-medium flex items-center gap-2 transition-colors">
                    <Trash2 className="w-4 h-4" /> Remove
                  </button>
                )}
              </div>
            </div>
            <div>
              <label className="block text-[13px] font-medium mb-2">Full name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} />
            </div>
            <div>
              <label className="block text-[13px] font-medium mb-2">Bio</label>
              <textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} rows={3} placeholder="A short line about what you do" className={`${input} h-auto py-2.5 resize-none`} />
            </div>
            <div className="flex items-center gap-4">
              <button type="submit" disabled={saving} className={primary}>{saving && <Loader2 className="w-4 h-4 animate-spin" />} Save changes</button>
              <Notice ok={msg.ok} text={msg.text} />
            </div>
          </form>
        </Section>

        <Section title="Skills" desc="Help teammates know what you are great at.">
          <div className="space-y-4">
            <SkillPicker selected={skills} onChange={setSkills} />
            <div className="flex items-center gap-4">
              <button type="button" onClick={saveSkills} disabled={savingSkills} className={primary}>{savingSkills && <Loader2 className="w-4 h-4 animate-spin" />} Save skills</button>
              <Notice ok={!skillsMsg.includes("Fail") && !skillsMsg.includes("wrong")} text={skillsMsg} />
            </div>
          </div>
        </Section>

        <Section title="Password" desc="Use a strong password you don't use anywhere else.">
          <form onSubmit={changePassword} className="space-y-4">
            <input type="password" required placeholder="Current password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} className={input} />
            <input type="password" required minLength={6} placeholder="New password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} className={input} />
            <div className="flex items-center gap-4">
              <button type="submit" disabled={changingPw} className={primary}>{changingPw && <Loader2 className="w-4 h-4 animate-spin" />} Update password</button>
              <Notice ok={pwMsg.ok} text={pwMsg.text} />
            </div>
          </form>
        </Section>

        <Section title="Notifications" desc="Get push alerts for messages, mentions and calls.">
          {!push.supported ? (
            <p className="text-[13px] text-muted">Push notifications are not supported in this browser.</p>
          ) : push.permission === "denied" ? (
            <p className="text-[13px] text-muted">Notifications are blocked. Allow them in your browser settings to enable alerts.</p>
          ) : (
            <button type="button" onClick={push.subscribed ? push.unsubscribe : push.subscribe} disabled={push.loading} className={push.subscribed ? "h-9 px-4 rounded-lg border border-border hover:bg-foreground/[0.04] text-[13px] font-medium flex items-center gap-2 transition-colors disabled:opacity-60" : primary}>
              {push.loading ? <Loader2 className="w-4 h-4 animate-spin" /> : push.subscribed ? <BellOff className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
              {push.subscribed ? "Turn off notifications" : "Turn on notifications"}
            </button>
          )}
        </Section>
      </div>
    </div>
  );
}
