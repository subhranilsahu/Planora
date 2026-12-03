# Background reminders (push) setup

Planora reminds you **2 hours, 1 hour and 30 minutes** before a task is due, even when the app and browser are closed. Only tasks with a due **time** get reminders.

How it works: your browser subscribes to push (service worker `public/sw.js`), the subscription is saved in `push_subscriptions`, and a Supabase Edge Function (`send-reminders`) runs every minute and sends the pushes.

Do these steps once, in order.

## 1. Run the migration

Supabase dashboard → SQL Editor → run `supabase/migrations/0005_push.sql`.

## 2. Make VAPID keys

In the project folder:

```bash
npx web-push generate-vapid-keys
```

You get a **Public Key** and a **Private Key**.

- Public key → `.env.local` as `VITE_VAPID_PUBLIC_KEY=...` (also add it to Vercel env vars later). Restart `npm run dev`.
- Private key → never in the app or in git. Only in Supabase secrets (step 3).

## 3. Deploy the function

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase secrets set VAPID_PUBLIC_KEY=<public> VAPID_PRIVATE_KEY=<private> VAPID_SUBJECT=mailto:you@example.com CRON_SECRET=<any long random string>
npx supabase functions deploy send-reminders --no-verify-jwt
```

`--no-verify-jwt` is fine: the function rejects any request that does not carry the `x-cron-secret` header.

## 4. Schedule it every minute

Supabase dashboard → Database → Extensions: enable **pg_cron** and **pg_net**. Then in the SQL Editor (put your real values in; do **not** save this in a migration or commit it):

```sql
select cron.schedule(
  'send-reminders-every-minute',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://<your-project-ref>.supabase.co/functions/v1/send-reminders',
    headers := '{"x-cron-secret": "<same CRON_SECRET as step 3>"}'::jsonb
  );
  $$
);
```

To stop it later: `select cron.unschedule('send-reminders-every-minute');`

## 5. Turn it on in the app

Open Planora → sidebar → **Background reminders** switch → allow notifications. Do this on each device you want reminders on.

## Notes

- Test: make a task due in about 31 minutes; within a minute or so you should get the "30 minutes" reminder. The function URL can also be called by hand to check it responds (`403` without the secret is correct).
- If a task is created with less time left than a reminder (e.g. 20 min left), the missed 2 h / 1 h reminders are skipped, not sent late.
- Changing a task's due time re-arms its reminders. Completing it stops them.
- **iPhone/iPad:** push only works after "Add to Home Screen" (iOS 16.4+), and the home-screen icon needs a PNG icon for best results.
- Push needs HTTPS (works on `localhost` for development).
