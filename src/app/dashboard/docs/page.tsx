"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Highlight from "@tiptap/extension-highlight";
import { toast } from "sonner";
import {
  Plus, FileText, Trash2, Loader2, Bold, Italic, Heading1, Heading2, List, ListOrdered, Quote, Undo, Redo,
  Search, Highlighter, Code, Maximize2, Minimize2, Download, FileDown, Menu, X, Check, SquareCode
} from "lucide-react";

type Doc = { id: string; title: string; content?: string; updatedAt: string; createdAt: string };

const editorStyles = `
.doc-editor .tiptap { outline: none; min-height: 55vh; font-size: 16px; line-height: 1.75; }
.doc-editor .tiptap > * + * { margin-top: 0.85em; }
.doc-editor .tiptap h1 { font-size: 2em; font-weight: 700; line-height: 1.2; letter-spacing: -0.02em; margin-top: 1.4em; }
.doc-editor .tiptap h2 { font-size: 1.5em; font-weight: 650; line-height: 1.3; letter-spacing: -0.015em; margin-top: 1.3em; }
.doc-editor .tiptap h3 { font-size: 1.2em; font-weight: 600; margin-top: 1.2em; }
.doc-editor .tiptap ul { list-style: disc; padding-left: 1.5em; }
.doc-editor .tiptap ol { list-style: decimal; padding-left: 1.5em; }
.doc-editor .tiptap li > p { margin: 0; }
.doc-editor .tiptap blockquote { border-left: 3px solid rgb(var(--accent)); padding-left: 1em; color: rgb(var(--muted)); }
.doc-editor .tiptap code { background: rgb(var(--foreground) / 0.08); padding: 0.15em 0.4em; border-radius: 5px; font-size: 0.9em; }
.doc-editor .tiptap pre { background: rgb(var(--foreground) / 0.06); border: 1px solid rgb(var(--border)); padding: 1em; border-radius: 10px; overflow-x: auto; }
.doc-editor .tiptap pre code { background: none; padding: 0; }
.doc-editor .tiptap mark { background: rgb(250 204 21 / 0.4); color: inherit; border-radius: 3px; padding: 0 2px; }
.doc-editor .tiptap p.is-editor-empty:first-child::before { content: attr(data-placeholder); color: rgb(var(--muted)); float: left; height: 0; pointer-events: none; }
@media print {
  body * { visibility: hidden; }
  .doc-print, .doc-print * { visibility: visible; }
  .doc-print { position: absolute; left: 0; top: 0; width: 100%; padding: 24px; }
}
`;

const SLASH = [
  { label: "Heading 1", icon: Heading1, run: (c: any) => c.toggleHeading({ level: 1 }) },
  { label: "Heading 2", icon: Heading2, run: (c: any) => c.toggleHeading({ level: 2 }) },
  { label: "Bullet list", icon: List, run: (c: any) => c.toggleBulletList() },
  { label: "Numbered list", icon: ListOrdered, run: (c: any) => c.toggleOrderedList() },
  { label: "Quote", icon: Quote, run: (c: any) => c.toggleBlockquote() },
  { label: "Code block", icon: SquareCode, run: (c: any) => c.toggleCodeBlock() },
];

function timeAgo(date: string) {
  const s = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return new Date(date).toLocaleDateString("en", { month: "short", day: "numeric" });
}

function toMarkdown(html: string) {
  const root = document.createElement("div");
  root.innerHTML = html;
  const walk = (n: Node, ordered = false, idx = 0): string => {
    if (n.nodeType === 3) return n.textContent || "";
    const el = n as HTMLElement;
    const kids = () => Array.from(el.childNodes).map((c, i) => walk(c, el.tagName === "OL", i)).join("");
    switch (el.tagName) {
      case "H1": return `# ${kids()}\n\n`;
      case "H2": return `## ${kids()}\n\n`;
      case "H3": return `### ${kids()}\n\n`;
      case "P": return `${kids()}\n\n`;
      case "STRONG": return `**${kids()}**`;
      case "EM": return `*${kids()}*`;
      case "MARK": return `==${kids()}==`;
      case "CODE": return el.parentElement?.tagName === "PRE" ? kids() : `\`${kids()}\``;
      case "PRE": return `\`\`\`\n${kids()}\n\`\`\`\n\n`;
      case "BLOCKQUOTE": return kids().trim().split("\n").map((l) => `> ${l}`).join("\n") + "\n\n";
      case "UL": return `${kids()}\n`;
      case "OL": return `${kids()}\n`;
      case "LI": return `${ordered ? `${idx + 1}.` : "-"} ${kids().trim()}\n`;
      case "BR": return "\n";
      default: return kids();
    }
  };
  return walk(root).trim() + "\n";
}

function Tool({ onClick, active, icon: Icon, title }: { onClick: () => void; active?: boolean; icon: React.ElementType; title: string }) {
  return (
    <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={onClick} title={title} aria-label={title} className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${active ? "bg-emerald-600/15 text-emerald-700 dark:text-emerald-400" : "text-muted hover:bg-foreground/[0.06] hover:text-foreground"}`}>
      <Icon className="w-4 h-4" />
    </button>
  );
}

export default function DocsPage() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeDoc, setActiveDoc] = useState<Doc | null>(null);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingDoc, setLoadingDoc] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [query, setQuery] = useState("");
  const [drawer, setDrawer] = useState(false);
  const [focus, setFocus] = useState(false);
  const [slash, setSlash] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [counts, setCounts] = useState({ words: 0, chars: 0 });

  const activeRef = useRef<string | null>(null);
  const lastSaved = useRef("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const slashPos = useRef(0);
  activeRef.current = activeId;

  function persist(id: string, body: object, onDone?: () => void) {
    return fetch(`/api/documents/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then((r) => {
        if (!r.ok) throw new Error();
        onDone?.();
      })
      .catch(() => {
        setStatus("idle");
        toast.error("Failed to save document");
      });
  }

  function schedule(html: string) {
    const id = activeRef.current;
    if (!id || html === lastSaved.current) return;
    setStatus("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      persist(id, { content: html }, () => {
        if (activeRef.current === id) lastSaved.current = html;
        setStatus("saved");
        setTimeout(() => setStatus("idle"), 1800);
      });
    }, 800);
  }

  function countText(text: string) {
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    setCounts({ words, chars: text.length });
  }

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit, Placeholder.configure({ placeholder: "Start writing, or type / for commands" }), Highlight.configure({ multicolor: true })],
    content: "",
    editorProps: {
      handleKeyDown: (view, e) => {
        if (e.key === "/" && view.state.selection.empty) {
          slashPos.current = view.state.selection.from;
          setSlash(true);
        } else if (e.key === "Escape" || e.key === " " || e.key === "Backspace") {
          setSlash(false);
        }
        return false;
      },
    },
    onUpdate: ({ editor }) => {
      schedule(editor.getHTML());
      countText(editor.getText());
    },
  });

  async function loadDocs(selectFirst = false) {
    try {
      const res = await fetch("/api/documents", { cache: "no-store" });
      const data = await res.json();
      const list: Doc[] = Array.isArray(data) ? data : [];
      setDocs(list);
      if (selectFirst && list.length) setActiveId(list[0].id);
    } catch {
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDocs(true);
  }, []);

  useEffect(() => {
    if (!activeId || !editor) return;
    setLoadingDoc(true);
    fetch(`/api/documents/${activeId}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setActiveDoc(d);
        setTitle(d.title || "Untitled");
        lastSaved.current = d.content || "";
        editor.commands.setContent(d.content || "");
        countText(editor.getText());
      })
      .catch(() => toast.error("Failed to load document"))
      .finally(() => setLoadingDoc(false));
  }, [activeId, editor]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (editor && activeRef.current) {
          const html = editor.getHTML();
          setStatus("saving");
          persist(activeRef.current, { content: html }, () => {
            lastSaved.current = html;
            setStatus("saved");
            toast.success("Document saved");
            setTimeout(() => setStatus("idle"), 1800);
          });
        }
      }
      if (e.key === "Escape") setSlash(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editor]);

  async function createDoc() {
    try {
      const res = await fetch("/api/documents", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: "Untitled" }) });
      const data = await res.json();
      if (!res.ok || !data.id) throw new Error();
      await loadDocs();
      setActiveId(data.id);
      setDrawer(false);
    } catch {
      toast.error("Failed to create document");
    }
  }

  async function removeDoc(id: string) {
    setConfirmId(null);
    try {
      const res = await fetch(`/api/documents/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      const rest = docs.filter((d) => d.id !== id);
      setDocs(rest);
      if (activeId === id) {
        setActiveId(rest[0]?.id || null);
        if (!rest.length) setActiveDoc(null);
      }
      toast.success("Document deleted");
    } catch {
      toast.error("Failed to delete document");
    }
  }

  async function saveTitle() {
    const next = title.trim() || "Untitled";
    setTitle(next);
    if (!activeId || next === activeDoc?.title) return;
    setStatus("saving");
    await persist(activeId, { title: next }, () => {
      setActiveDoc((d) => (d ? { ...d, title: next } : d));
      setDocs((p) => p.map((d) => (d.id === activeId ? { ...d, title: next } : d)));
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 1800);
    });
  }

  function exportMarkdown() {
    if (!editor) return;
    const blob = new Blob([`# ${title}\n\n${toMarkdown(editor.getHTML())}`], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title || "Untitled"}.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported as Markdown");
  }

  function runSlash(cmd: (typeof SLASH)[number]) {
    if (!editor) return;
    const from = slashPos.current;
    const chain = editor.chain().focus();
    if (editor.state.doc.textBetween(from, from + 1) === "/") chain.deleteRange({ from, to: from + 1 });
    cmd.run(chain).run();
    setSlash(false);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? docs.filter((d) => d.title.toLowerCase().includes(q)) : docs;
  }, [docs, query]);

  if (!editor || loading) {
    return <div className="h-full min-h-[400px] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted" /></div>;
  }

  const list = (
    <div className="h-full flex flex-col">
      <div className="h-14 px-4 border-b border-border flex items-center justify-between flex-shrink-0">
        <h2 className="text-[14px] font-semibold !tracking-normal !text-[14px]">Documents</h2>
        <div className="flex items-center gap-1">
          <button onClick={createDoc} className="w-8 h-8 rounded-lg hover:bg-foreground/[0.06] flex items-center justify-center text-muted hover:text-foreground transition-colors" aria-label="New document"><Plus className="w-4 h-4" /></button>
          <button onClick={() => setDrawer(false)} className="md:hidden w-8 h-8 rounded-lg hover:bg-foreground/[0.06] flex items-center justify-center" aria-label="Close"><X className="w-4 h-4" /></button>
        </div>
      </div>
      <div className="p-3 flex-shrink-0">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" className="w-full h-9 pl-9 pr-3 rounded-lg border border-border bg-background text-[13px] focus:outline-none focus:border-emerald-600" />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-0.5">
        {filtered.length === 0 && <p className="text-center text-[13px] text-muted py-10">{docs.length ? "No matches" : "No documents yet"}</p>}
        {filtered.map((d) => (
          <div key={d.id} className={`group relative rounded-lg transition-colors ${activeId === d.id ? "bg-emerald-600/10" : "hover:bg-foreground/[0.05]"}`}>
            <button onClick={() => { setActiveId(d.id); setDrawer(false); setConfirmId(null); }} className="w-full text-left px-3 py-2.5 pr-10">
              <p className={`text-[13.5px] truncate ${activeId === d.id ? "font-semibold text-emerald-700 dark:text-emerald-400" : "font-medium"}`}>{d.title}</p>
              <p className="text-[11px] text-muted mt-0.5">{timeAgo(d.updatedAt)}</p>
            </button>
            {confirmId === d.id ? (
              <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex gap-1">
                <button onClick={() => removeDoc(d.id)} className="h-7 px-2 rounded-md bg-red-600 text-white text-[11px] font-medium">Delete</button>
                <button onClick={() => setConfirmId(null)} className="h-7 w-7 rounded-md hover:bg-foreground/10 flex items-center justify-center" aria-label="Cancel"><X className="w-3.5 h-3.5" /></button>
              </div>
            ) : (
              <button onClick={() => setConfirmId(d.id)} className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-md opacity-0 group-hover:opacity-100 text-muted hover:text-red-600 hover:bg-red-500/10 flex items-center justify-center transition" aria-label="Delete document"><Trash2 className="w-3.5 h-3.5" /></button>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="h-full flex min-h-0">
      <style>{editorStyles}</style>

      {!focus && <aside className="hidden md:block w-64 flex-shrink-0 border-r border-border bg-card">{list}</aside>}
      {drawer && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDrawer(false)} />
          <aside className="relative w-72 max-w-[85%] bg-background border-r border-border">{list}</aside>
        </div>
      )}

      <section className="flex-1 min-w-0 flex flex-col">
        {!activeId ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <span className="w-12 h-12 rounded-xl bg-emerald-600/10 text-emerald-600 flex items-center justify-center mb-4"><FileText className="w-6 h-6" /></span>
            <h2 className="text-xl font-semibold">Write something great</h2>
            <p className="mt-1.5 text-[14px] text-muted">Create a document to get started.</p>
            <button onClick={createDoc} className="mt-5 h-10 px-5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[14px] font-medium flex items-center gap-2 transition-colors"><Plus className="w-4 h-4" /> New document</button>
            <button onClick={() => setDrawer(true)} className="md:hidden mt-3 text-[13px] text-muted">Browse documents</button>
          </div>
        ) : (
          <>
            <div className="h-14 px-4 md:px-6 border-b border-border flex items-center gap-2 flex-shrink-0">
              <button onClick={() => setDrawer(true)} className="md:hidden w-8 h-8 rounded-lg hover:bg-foreground/[0.06] flex items-center justify-center" aria-label="Documents"><Menu className="w-4 h-4" /></button>
              <p className="text-[12px] text-muted flex items-center gap-1.5 min-w-[70px]">
                {status === "saving" && <><Loader2 className="w-3 h-3 animate-spin" /> Saving</>}
                {status === "saved" && <><Check className="w-3 h-3 text-emerald-600" /> Saved</>}
              </p>
              <div className="flex-1" />
              <span className="hidden sm:block text-[12px] text-muted mr-2">{counts.words} words · {Math.max(1, Math.ceil(counts.words / 200))} min read</span>
              <button onClick={() => setFocus((f) => !f)} className="hidden md:flex w-8 h-8 rounded-lg hover:bg-foreground/[0.06] items-center justify-center text-muted" title="Focus mode" aria-label="Focus mode">{focus ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}</button>
              <button onClick={exportMarkdown} className="w-8 h-8 rounded-lg hover:bg-foreground/[0.06] flex items-center justify-center text-muted" title="Export as Markdown" aria-label="Export as Markdown"><Download className="w-4 h-4" /></button>
              <button onClick={() => window.print()} className="w-8 h-8 rounded-lg hover:bg-foreground/[0.06] flex items-center justify-center text-muted" title="Print or save as PDF" aria-label="Print or save as PDF"><FileDown className="w-4 h-4" /></button>
            </div>

            {!focus && (
              <div className="border-b border-border px-4 md:px-6 py-2 flex items-center gap-0.5 overflow-x-auto flex-shrink-0">
                <Tool onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive("bold")} icon={Bold} title="Bold" />
                <Tool onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive("italic")} icon={Italic} title="Italic" />
                <Tool onClick={() => editor.chain().focus().toggleHighlight().run()} active={editor.isActive("highlight")} icon={Highlighter} title="Highlight" />
                <Tool onClick={() => editor.chain().focus().toggleCode().run()} active={editor.isActive("code")} icon={Code} title="Inline code" />
                <span className="w-px h-4 bg-border mx-1.5" />
                <Tool onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} active={editor.isActive("heading", { level: 1 })} icon={Heading1} title="Heading 1" />
                <Tool onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} active={editor.isActive("heading", { level: 2 })} icon={Heading2} title="Heading 2" />
                <span className="w-px h-4 bg-border mx-1.5" />
                <Tool onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive("bulletList")} icon={List} title="Bullet list" />
                <Tool onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive("orderedList")} icon={ListOrdered} title="Numbered list" />
                <Tool onClick={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive("blockquote")} icon={Quote} title="Quote" />
                <span className="w-px h-4 bg-border mx-1.5" />
                <Tool onClick={() => editor.chain().focus().undo().run()} icon={Undo} title="Undo" />
                <Tool onClick={() => editor.chain().focus().redo().run()} icon={Redo} title="Redo" />
              </div>
            )}

            <div className="flex-1 overflow-y-auto relative">
              {loadingDoc && <div className="absolute inset-0 z-10 bg-background/70 flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin text-muted" /></div>}
              <div className="doc-print doc-editor max-w-3xl mx-auto px-5 md:px-10 py-10 md:py-14">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onBlur={saveTitle}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); editor.commands.focus("start"); } }}
                  placeholder="Untitled"
                  className="w-full bg-transparent text-3xl md:text-4xl font-bold tracking-tight focus:outline-none mb-6"
                />
                <EditorContent editor={editor} />
              </div>

              {slash && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setSlash(false)} />
                  <div className="fixed z-50 left-1/2 -translate-x-1/2 bottom-24 w-64 rounded-xl border border-border bg-background shadow-xl p-1.5">
                    <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Insert</p>
                    {SLASH.map((c) => (
                      <button key={c.label} onMouseDown={(e) => e.preventDefault()} onClick={() => runSlash(c)} className="w-full flex items-center gap-3 px-3 h-9 rounded-lg hover:bg-foreground/[0.06] text-[13px] font-medium text-left">
                        <c.icon className="w-4 h-4 text-muted" /> {c.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
