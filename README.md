# Pane

Pane is a link-in-bio website with guided setup, a live editor, and mobile-friendly published pages.

## Run locally

Use Node.js 22.17 or newer.

```sh
npm ci
npm run dev
```

Open [Pane](http://localhost:3000/) or [try Studio](http://localhost:3000/studio/demo) without an account. Published pages use `/p/<handle>`.

## Supabase

Set `PANE_SUPABASE_URL` and `PANE_SUPABASE_PUBLISHABLE_KEY` in `.env.local` to use Supabase Auth. Use email and password in the app. If email confirmation is enabled, confirm the account and sign in afterward.

For password reset emails, add your Pane origin followed by `/reset-password/confirm` to the allowed redirect URLs in Supabase Auth. Set `PANE_SITE_URL` to that origin in production.

For hosted profiles, apply [the Pane migration](supabase/migrations/20261206000000_pane.sql) using the project’s SQL Editor or the Supabase CLI, then set `PANE_STORAGE=supabase` and restart Pane. The migration separates private drafts from public snapshots and applies owner-scoped row-level security. It does not move existing SQLite drafts.

Pane defaults to SQLite profile storage, including when Supabase Auth is configured. Set `PANE_DB_PATH` to use a persistent volume, or leave it unset for `.pane/pane.sqlite`. Set `PANE_AUTH_PROVIDER=local` to test local accounts without contacting Supabase.

Run `npm run build` and `npm start` on a Node.js host behind HTTPS. Set `PANE_SITE_URL` to the public origin for social previews.

Example profiles are fictional. Their portraits and cover artwork were made for the demo. Font and platform-icon notices are in `public/fonts` and `public/icons`.
# pane
