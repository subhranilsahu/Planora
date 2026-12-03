# Planora
HEAD

A calm, focused personal productivity app: tasks, projects, and a clear view of your day.

**Stack:** React + Vite + TypeScript, Tailwind CSS v4, Motion, TanStack Query, React Router, Supabase (Postgres + Auth), deployed on Vercel.

## Getting started

Requires Node.js 20.19 or newer.

1. **Create a Supabase project** at [supabase.com](https://supabase.com).
2. **Apply the database schema:** open the Supabase dashboard, go to SQL Editor, and run each file in `supabase/migrations/` in order (`0001_init.sql`, `0002_grants.sql`, `0003_tags.sql`, then `0004_reminders.sql`).
3. **Add your keys:** copy `.env.example` to `.env.local` and fill in the project URL and anon key (Project Settings, API). Never commit `.env.local`, and never put the `service_role` key in the frontend.
4. **Configure sign-in** (Supabase dashboard, Authentication):
   - **URL Configuration:** set *Site URL* to `http://localhost:5173` and add the same address under *Redirect URLs*. When you deploy, add your Vercel URL too. (New projects default to port 3000, which breaks the confirmation link.)
   - **Sign In / Providers, Email:** *Confirm email* is on by default, so new users must click a link in their inbox. For quick local testing you can turn it off.
5. **Install and run:**
   ```bash
   npm install
   npm run dev
   ```
6. Open the URL Vite prints (usually http://localhost:5173).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Type-check only |

## Project structure

```
supabase/migrations/   SQL schema + Row Level Security policies
src/
  app/                 App shell: providers, router, top-level pages
  components/ui/       Reusable design-system pieces (Button, Input, Dialog...)
  components/layout/   Sidebar, header, page frames
  features/            One folder per feature: auth, tasks, projects, views,
                       dashboard, calendar, search (components + hooks + queries)
  hooks/               Hooks shared across features
  lib/                 Supabase client, env validation, small utilities
  styles/              Design tokens and global CSS
  types/               Shared TypeScript types (database types live here)
```

## Data and security

All data lives in Supabase Postgres. Changes appear instantly on screen and save in the background; if a save fails, the change is rolled back and a message is shown. Tasks saved in the browser by earlier versions are moved into the account automatically on first load. Every table has Row Level Security enabled, so a signed-in user can only read and write their own rows. The browser only ever holds the public anon key.

## Roadmap

- [x] **Phase 0:** project scaffold, design tokens, Supabase client, database schema
- [x] **Phase 1:** design system and core UI components
- [x] **Phase 2:** app shell, routing, task UI
- [x] **Phase 3:** authentication (sign up, login, logout, protected routes)
- [x] **Phase 4:** tasks stored in Supabase (optimistic updates), projects, Inbox / Today / Upcoming / Completed
- [x] **Phase 5:** tags, search, filters, dashboard, calendar
  - [x] 5A: search, filters and sorting
  - [x] 5B: tags
  - [x] 5C: dashboard (daily progress, streak, weekly chart, stats) and calendar
- [x] **Phase 6:** recurring tasks, reminders (while the app is open), drag-and-drop (sidebar and calendar), keyboard shortcuts and quick-find palette
- [ ] **Phase 7:** testing, accessibility, deployment polish
planora is a simple space to plan things, stay organized, and keep life a little less chaotic.

