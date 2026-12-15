<div align="center">

# Nexus

**One workspace for team chat, tasks, documents and calls.**

[Live demo](https://nexus-teslim1.vercel.app) · [Report a bug](https://github.com/Alajagusi12/nexus/issues)

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?style=flat-square&logo=prisma)

</div>

---

## Try it in one click

Open the [live demo](https://nexus-teslim1.vercel.app) and press **Try live demo**. No signup is needed. Each visitor gets a private sandbox workspace with sample tasks, documents and conversations, deleted automatically after 24 hours.

## Why Nexus

Teams lose time switching between a chat app, a task tracker, a document editor and a video tool. Nexus brings them into a single real-time workspace with shared permissions and one search.

## Features

**Messaging**
- Direct messages and group chats with threads, reactions, pinned messages and message editing
- File sharing with drag-and-drop and paste-to-send, voice notes recorded in the browser
- Live typing indicators and presence
- AI thread summaries and action-item extraction

**Calls**
- Voice and video calls powered by LiveKit, with incoming-call popups

**Tasks**
- Kanban board with drag-and-drop, priorities, due dates, labels, subtasks and comments
- Create a task straight from a chat message
- Calendar view of deadlines

**Documents**
- Rich-text editor built on Tiptap with slash commands, autosave, focus mode and word count
- Export to Markdown or print to PDF

**Workspaces**
- Multiple workspaces with Owner, Admin, Member and Guest roles
- Invite links, ownership transfer and an activity log

**Everything else**
- Analytics dashboard for tasks and message activity
- Global command palette (`Ctrl K`) and `G`-key page shortcuts
- Push notifications, light and dark themes, responsive layout

## Tech stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4, Framer Motion |
| Database | PostgreSQL with Prisma 6 |
| Auth | NextAuth v5 (credentials, bcrypt) |
| Realtime | Supabase Realtime |
| Video | LiveKit |
| Editor | Tiptap |
| Charts | Recharts |
| AI | Google Gemini |
| Notifications | Web Push |

## Free to run

Nexus is built to run at no cost on free tiers, which makes it a good fit for a portfolio project:

| Service | Used for |
| --- | --- |
| Vercel (Hobby) | Hosting and a daily health-check cron |
| Supabase (free) | PostgreSQL database and Realtime |
| LiveKit Cloud (free) | Voice and video calls |
| Google Gemini (free tier) | AI summaries and action items |

Free-tier limits are set by each provider and can change. A scheduled `/api/health` check runs once a day so the free database stays active, and expired demo data is cleaned up at the same time.

## Getting started

**Requirements:** Node.js 20+, a PostgreSQL database, and accounts for Supabase and LiveKit.

```bash
git clone https://github.com/Alajagusi12/nexus.git
cd nexus
npm install
```

Create a `.env` file with these variables:

```bash
DATABASE_URL=
AUTH_SECRET=
NEXTAUTH_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
LIVEKIT_API_KEY=
LIVEKIT_API_SECRET=
NEXT_PUBLIC_LIVEKIT_URL=
GEMINI_API_KEY=
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
```

Set up the database and start the app:

```bash
npx prisma db push
npm run dev
```

Open http://localhost:3000.

## Project structure

```
src/
  app/
    api/            REST routes (auth, tasks, documents, conversations, workspaces, demo)
    dashboard/      App pages: overview, chat, tasks, docs, calendar, team, analytics, settings
  components/       Shared UI: command palette, notifications, workspace switcher, call popups
  lib/              Prisma client, storage, push helpers
prisma/             Database schema
```

## Author

Built by [Teslim](https://github.com/Alajagusi12).
