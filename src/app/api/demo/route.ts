import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const hits = new Map<string, number[]>();
const LIMIT = 6;
const WINDOW = 60 * 60 * 1000;
const TTL = 24 * 60 * 60 * 1000;

const day = (n: number) => new Date(Date.now() + n * 86400000);

async function cleanup() {
  try {
    const cutoff = new Date(Date.now() - TTL);
    await prisma.workspace.deleteMany({ where: { slug: { startsWith: "demo-" }, createdAt: { lt: cutoff } } });
    await prisma.user.deleteMany({ where: { email: { endsWith: "@demo.nexus.app" }, createdAt: { lt: cutoff } } });
  } catch {}
}

export async function POST(req: Request) {
  try {
    const ip = (req.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
    const now = Date.now();
    const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW);
    if (recent.length >= LIMIT) {
      return NextResponse.json({ error: "Too many demo sessions. Please try again later." }, { status: 429 });
    }
    hits.set(ip, [...recent, now]);

    await cleanup();

    const id = randomBytes(4).toString("hex");
    const password = randomBytes(12).toString("base64url");
    const hashed = await bcrypt.hash(password, 10);
    const email = `visitor-${id}@demo.nexus.app`;

    const visitor = await prisma.user.create({ data: { email, name: "Demo Visitor", password: hashed, bio: "Exploring Nexus" } });
    const mates = await Promise.all(
      [
        { name: "Amara Okafor", skills: ["Product", "Roadmapping"] },
        { name: "Daniel Reyes", skills: ["Backend", "APIs"] },
        { name: "Priya Nair", skills: ["Design", "Accessibility"] },
      ].map((m, i) =>
        prisma.user.create({
          data: { email: `${m.name.split(" ")[0].toLowerCase()}-${id}@demo.nexus.app`, name: m.name, skills: JSON.stringify(m.skills), bio: i === 0 ? "Head of Product" : null },
        })
      )
    );
    const [amara, daniel, priya] = mates;

    const workspace = await prisma.workspace.create({
      data: {
        name: "Acme Product Team",
        slug: `demo-${id}`,
        members: {
          create: [
            { userId: visitor.id, role: "OWNER" },
            { userId: amara.id, role: "ADMIN" },
            { userId: daniel.id, role: "MEMBER" },
            { userId: priya.id, role: "MEMBER" },
          ],
        },
      },
    });

    const sub = (titles: [string, boolean][]) => titles.map(([title, completed], i) => ({ id: `${id}-s${i}`, title, completed }));
    const note = (content: string, name: string, ago: number) => ({ id: `${id}-c${ago}`, content, createdAt: new Date(Date.now() - ago * 3600000).toISOString(), user: { name, image: null } });

    const tasks = [
      { title: "Draft Q1 product roadmap", status: "TODO", priority: "HIGH", due: 5, who: amara.id, labels: ["Planning"], description: "Outline themes and milestones for the quarter." },
      { title: "Write API rate-limit policy", status: "TODO", priority: "MEDIUM", due: 9, who: daniel.id, labels: ["Backend"] },
      { title: "Plan customer interview sessions", status: "TODO", priority: "LOW", due: 12, who: priya.id, labels: ["Research"] },
      { title: "Fix mobile nav overflow", status: "TODO", priority: "URGENT", due: -2, who: visitor.id, labels: ["Bug"] },
      { title: "Redesign billing page", status: "IN_PROGRESS", priority: "HIGH", due: 3, who: visitor.id, labels: ["Design", "Frontend"], subtasks: sub([["Audit current flow", true], ["Wireframes", true], ["High-fidelity mockups", false], ["Handoff to engineering", false]]), comments: [note("Mockups look great so far. Can we simplify the plan picker?", "Priya Nair", 5)] },
      { title: "Migrate notifications to push", status: "IN_PROGRESS", priority: "URGENT", due: 1, who: daniel.id, labels: ["Backend"], subtasks: sub([["Service worker", true], ["Subscription API", true], ["Delivery testing", false]]) },
      { title: "Onboarding flow v2", status: "IN_PROGRESS", priority: "MEDIUM", due: 6, who: amara.id, labels: ["Growth"] },
      { title: "Accessibility audit fixes", status: "REVIEW", priority: "HIGH", due: 2, who: priya.id, labels: ["Accessibility"], comments: [note("Ready for review. Contrast and focus states are done.", "Priya Nair", 2)] },
      { title: "Update pricing page copy", status: "REVIEW", priority: "LOW", due: 4, who: visitor.id, labels: ["Marketing"] },
      { title: "Ship workspace invite links", status: "DONE", priority: "MEDIUM", due: -3, who: daniel.id, labels: ["Feature"] },
      { title: "Set up CI pipeline", status: "DONE", priority: "HIGH", due: -6, who: amara.id, labels: ["DevOps"] },
      { title: "Publish release notes", status: "DONE", priority: "LOW", due: -1, who: visitor.id, labels: ["Docs"] },
    ];

    const orders: Record<string, number> = {};
    for (const t of tasks) {
      orders[t.status] = (orders[t.status] || 0) + 1;
      await prisma.task.create({
        data: {
          title: t.title,
          description: t.description || null,
          status: t.status as "TODO",
          priority: t.priority as "LOW",
          dueDate: day(t.due),
          workspaceId: workspace.id,
          creatorId: amara.id,
          assigneeId: t.who,
          order: orders[t.status],
          labels: t.labels,
          subtasks: t.subtasks || [],
          comments: t.comments || [],
        },
      });
    }

    await prisma.document.createMany({
      data: [
        {
          title: "Q1 product roadmap",
          workspaceId: workspace.id,
          createdById: amara.id,
          content: "<h1>Q1 product roadmap</h1><p>Our focus this quarter is <strong>reliability</strong>, <strong>onboarding</strong> and <strong>team insights</strong>.</p><h2>Themes</h2><ul><li>Faster, more reliable real-time sync</li><li>A guided onboarding experience</li><li>Analytics that teams actually use</li></ul><blockquote><p>Ship less, but ship it well.</p></blockquote>",
        },
        {
          title: "Team handbook",
          workspaceId: workspace.id,
          createdById: visitor.id,
          content: "<h1>Team handbook</h1><h2>How we work</h2><ol><li>Write things down in documents</li><li>Track work on the task board</li><li>Keep conversations in chat</li></ol><p>Press <code>/</code> in any document to insert headings, lists and code blocks.</p>",
        },
      ],
    });

    const ago = (m: number) => new Date(Date.now() - m * 60000);
    const post = (conversationId: string, userId: string, content: string, minutes: number, extra: Record<string, unknown> = {}) =>
      prisma.message.create({ data: { conversationId, userId, content, createdAt: ago(minutes), ...extra } });

    const general = await prisma.conversation.create({
      data: { name: "general", isGroup: true, workspaceId: workspace.id, members: { create: [visitor, amara, daniel, priya].map((u) => ({ userId: u.id })) } },
    });
    await post(general.id, amara.id, "Welcome to Acme Product Team! This is where we share updates and keep each other unblocked.", 180, { pinnedAt: ago(170) });
    await post(general.id, daniel.id, "Push notifications are in staging. I'd love a second pair of eyes on the delivery tests.", 95);
    const billing = await post(general.id, priya.id, "Billing page mockups are ready for feedback. Thoughts on simplifying the plan picker?", 60, {
      reactions: JSON.stringify({ "👍": [amara.id, daniel.id], "🔥": [visitor.id] }),
    });
    await post(general.id, amara.id, "Love the direction. Let's cut the plan picker down to three options.", 52, { parentId: billing.id });
    await post(general.id, visitor.id, "Agreed. I'll update the task and share a revised mockup today.", 45, { parentId: billing.id });
    await post(general.id, amara.id, "Reminder: roadmap review on Friday. Please add your notes to the Q1 roadmap doc.", 20);

    const dm = await prisma.conversation.create({
      data: { isGroup: false, workspaceId: workspace.id, members: { create: [visitor, amara].map((u) => ({ userId: u.id })) } },
    });
    await post(dm.id, amara.id, "Hey! Thanks for checking out the demo.", 15);
    await post(dm.id, amara.id, "Try dragging a task on the board, or press / inside a document to see the editor commands.", 14);

    return NextResponse.json({ email, password });
  } catch (err) {
    console.error("Demo error:", err);
    return NextResponse.json({ error: "Could not start the demo. Please try again." }, { status: 500 });
  }
}
