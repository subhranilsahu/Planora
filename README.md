# Planora

A calm, focused personal productivity app: tasks, projects, and a clear view of your day.

**Stack:** React + Vite + TypeScript, Tailwind CSS v4, Motion, TanStack Query, React Router, Supabase (Postgres + Auth + Edge Functions), deployed on Vercel.

## Features

- Tasks with due dates and times, priorities, projects, tags, repeat rules and reminders
- Inbox, Today, Upcoming, Completed, Calendar (click a day to add a task), search with filters, dashboard with streak and weekly chart
- Drag a task onto a project, Today or a calendar day; keyboard shortcuts and a quick-find palette (`Cmd/Ctrl + K`)
- Background reminders 2 hours, 1 hour and 30 minutes before a task is due, even when the app is closed (web push)
- Light, dark and auto themes, and an accent colour wheel that recolours the whole app
- Accessible: skip link, per-page titles, keyboard focus handling, reduced-motion support

## Getting started

Requires Node.js 20.19 or newer.

1. **Create a Supabase project** at [supabase.com](https://supabase.com).
2. **Apply the database schema:** Supabase dashboard, SQL Editor, run each file in `supabase/migrations/` in order: `0001_init.sql`, `0002_grants.sql`, `0003_tags.sql`, `0004_reminders.sql`, `0005_push.sql`, `0006_security.sql`.
3. **Add your keys:** copy `.env.example` to `.env.local` and fill in the project URL and anon key (Project Settings, API). Never commit `.env.local`, and never put the `service_role` key in the frontend.
4. **Configure sign-in** (Supabase dashboard, Authentication):
   - **URL Configuration:** set *Site URL* to `http://localhost:5173` and add the same address under *Redirect URLs*. When you deploy, add your Vercel URL too.
   - **Sign In / Providers, Email:** keep *Confirm email* on and set the minimum password length to 10. See `SECURITY.md`.
5. **Install and run:**
   ```bash
   npm install
   npm run dev
   ```
6. Open the URL Vite prints (usually http://localhost:5173).

Background reminders need extra one-time setup: see `supabase/PUSH_SETUP.md`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Type-check only |
| `npm test` | Run the unit tests once |
| `npm run test:watch` | Re-run tests as you edit |

## Deploying to Vercel

1. Push the project to a GitHub repository (`.env.local` is git-ignored, so your keys stay private).
2. At [vercel.com](https://vercel.com), choose *Add New, Project*, and import the repository. Vercel detects Vite; keep the defaults (build command `npm run build`, output `dist`).
3. Under *Environment Variables* add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_VAPID_PUBLIC_KEY` (only if you set up background reminders)
4. Deploy. `vercel.json` adds the security headers and makes page refreshes work on every route.
5. In Supabase, Authentication, URL Configuration: set *Site URL* to your Vercel address and add it to *Redirect URLs*.
6. Open the live site with the browser console open. A red "Refused to..." message means the Content-Security-Policy in `vercel.json` blocked something.

Whenever you change an environment variable on Vercel, redeploy so the new value is built in.

## Project structure

```
supabase/migrations/   SQL schema, Row Level Security policies, hardening
supabase/functions/    Edge Function that sends background reminders
public/                Service worker (push), manifest, theme bootstrap, favicon
src/
  app/                 App shell: providers, router, top-level pages
  components/ui/       Reusable design-system pieces (Button, Input, Dialog...)
  components/layout/   Sidebar, header, accent picker, page frames
  features/            One folder per feature: auth, tasks, projects, views,
                       dashboard, calendar, search, tags, shortcuts,
                       reminders, push
  hooks/               Hooks shared across features
  lib/                 Supabase client, env validation, dates, recurrence
  styles/              Design tokens and global CSS
  test/                Test helpers
  types/               Shared TypeScript types (database types live here)
```

## Data and security

All data lives in Supabase Postgres. Changes appear instantly on screen and save in the background; if a save fails, the change is rolled back and a message is shown. Every table has Row Level Security enabled, so a signed-in user can only read and write their own rows. The browser only ever holds the public anon key. The full list of protections and the checklist for the Supabase dashboard are in `SECURITY.md`.

## Roadmap

- [x] **Phase 0:** project scaffold, design tokens, Supabase client, database schema
- [x] **Phase 1:** design system and core UI components
- [x] **Phase 2:** app shell, routing, task UI
- [x] **Phase 3:** authentication (sign up, login, logout, protected routes)
- [x] **Phase 4:** tasks stored in Supabase (optimistic updates), projects, Inbox / Today / Upcoming / Completed
- [x] **Phase 5:** tags, search, filters, dashboard, calendar
- [x] **Phase 6:** recurring tasks, reminders, drag-and-drop, keyboard shortcuts and quick-find palette
- [x] **Phase 7:** unit tests, accessibility pass, security hardening, deployment setup
  - [ ] Deploy to Vercel and run the checks in "Deploying to Vercel"
