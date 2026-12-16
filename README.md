# cerebro-todo-app
Tickoff: a simple to-do list web app with user accounts. Built by Team Cerebro for the ATF AI Challenge warm-up. Next.js, TypeScript, Supabase, deployed on Vercel.

# Tickoff: to-do list web app

A small to-do list app with user accounts. Users sign up, make lists, add items, tick them off, and see the same data from any device.

**Live URL:** `PASTE-YOUR-VERCEL-URL-HERE`
**Test account:** `PASTE-EMAIL` / `PASTE-PASSWORD` (has several lists with a mix of done and open items)

## What it does

- Sign up, log in, log out. The session survives page refreshes.
- Signed-out visitors are redirected to the login page before any list page loads.
- Clear errors for wrong credentials, duplicate accounts and empty fields.
- Create, rename and delete lists (deleting asks for confirmation). Each list shows how many items are open.
- Add, edit, delete items. Tick and untick items; done items are struck through and move to the bottom.
- Data lives in the database, so it is the same on every browser and device.
- Extras: filter by All / Open / Done, "Clear completed", dark mode, full keyboard use and screen-reader labels, CI that type-checks and builds on every push.

## Stack and hosting

- Next.js 15 (App Router) and TypeScript
- Supabase for authentication (passwords are hashed by Supabase, never stored in plain text) and Postgres
- Hosted on Vercel over HTTPS

## How data is kept private

Access is enforced in the database with Postgres row level security (`supabase/schema.sql`). Every list and item row stores its owner's `user_id`, and policies only allow a user to read or change rows they own. Items can only be added to a list the user owns. This holds even if someone edits URLs or calls the API directly. Signed-out requests have no policy and read nothing.

The browser only ever holds the public anon key. The `service_role` key is not used anywhere in this project and must never be added to it. Secrets stay in environment variables, not in the repository (`.env*` files are git-ignored).

## Run it locally

1. Install Node.js 20 or newer.
2. Create a free Supabase project at supabase.com.
3. In Supabase, open **SQL Editor**, paste the contents of `supabase/schema.sql` and run it.
4. In Supabase, open **Authentication, Providers, Email** and turn **Confirm email** off while testing, so new accounts can log in straight away.
5. Copy `.env.example` to `.env.local` and fill in the project URL and anon key (Supabase, Project Settings, API).
6. Run:

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy

1. Push this repository to GitHub.
2. Import it in Vercel and add the two environment variables from `.env.example`.
3. Deploy. Then in Supabase, **Authentication, URL Configuration**, set the Site URL to your Vercel URL.
4. Sign up on the live URL with the test email, then (optionally) run `supabase/seed-demo.sql` in the SQL Editor to add sample lists and items to that account.

## Check that users cannot see each other's data

1. Sign up two accounts, A and B, and create a list in A.
2. Copy the list's URL from account A (`/lists/<id>`).
3. Log in as B and open that URL. It should show "List not found".

## Known issues

Fill this in after testing the live site. Things to be aware of:

- Free Supabase projects may pause after a period of inactivity; keep the project active during judging.
- If email confirmation is turned on in Supabase, new users must click an emailed link before they can log in.
- No password reset yet.