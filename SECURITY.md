# Planora security

## Layers already in the code

| Layer | Where |
|---|---|
| Row Level Security on every table; users only see and change their own rows | `supabase/migrations/0001`, `0003`, `0005` |
| A task can only point at your own project; a tag link only joins your own task and tag | RLS `with check` in `0001`, `0003` |
| Explicit table grants (nothing open to signed-out visitors) | `0002_grants.sql` |
| Length and format limits in the database (title, description, colours, reminders, push endpoint) | `0001`, `0004`, `0006` |
| Only the public anon key is in the browser; `service_role` and the VAPID private key live only in Supabase secrets | `.env.example`, `supabase/PUSH_SETUP.md` |
| `.env*` is git-ignored | `.gitignore` |
| Input validation with Zod on login and signup; passwords 10-72 characters | `src/features/auth/schemas.ts` |
| Security headers: strict Content-Security-Policy (no inline scripts, only Supabase and Google Fonts allowed), HSTS, no framing, no MIME sniffing, referrer and permissions policies | `vercel.json` |
| Push function rejects requests without the secret header; push notifications only open same-site paths | `supabase/functions/send-reminders`, `public/sw.js` |
| Push endpoints must be `https`, max 20 devices per user | `0006_security.sql` |
| React escapes all text, so task titles cannot inject HTML | no `dangerouslySetInnerHTML` is used |

## Do these in the Supabase dashboard (cannot be done from code)

Authentication -> Sign In / Providers and Settings:
1. **Confirm email** on, so nobody signs up with someone else's address.
2. **Minimum password length 10**, and require letters + digits (or "leaked password protection" if your plan has it).
3. **Rate limits** (Authentication -> Rate Limits): keep the defaults or lower them.
4. **Attack protection / CAPTCHA** (Cloudflare Turnstile or hCaptcha): turn on once the app is public.
5. **URL Configuration**: set Site URL to your real Vercel URL and list only your own URLs under Redirect URLs.
6. Turn off sign-in providers you do not use.
7. Optional: enable MFA.

Other:
- Database -> Advisors (Security): run it and fix anything it flags.
- Edge Functions -> Secrets: replace the test `CRON_SECRET` with a long random string, and update the cron SQL to the same value.
- Never put the `service_role` key in a `VITE_` variable or commit it.

## Before and after each release

- `npm audit` and `npm outdated`; Dependabot is configured in `.github/dependabot.yml`.
- After deploying, open the live site with the browser console open. A red "Refused to ..." message means the Content-Security-Policy in `vercel.json` blocked something; add only the host that is needed.
- GitHub repo: turn on **Secret scanning** and **Push protection**.

## Known limits

- Supabase keeps the login session in the browser's local storage. That is why the CSP forbids inline scripts: it is the main defence against stolen sessions.
- Reminders need the person to turn on notifications on each device.
