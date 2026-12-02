# Shiplog

Shiplog turns merged pull requests into release notes customers can read. Sign in with GitHub, connect a repo, click **Draft release notes**, edit, and publish to a public changelog page.

Live: https://shiplog-ruddy-seven.vercel.app

**Portfolio project by Nannam.** The landing page's company names, metrics and testimonials are made up. The app itself works.

## What it does

1. **Sign in with GitHub** (Supabase Auth).
2. **Create a workspace** and pick its public URL, like `/c/acme`.
3. **Connect a public repo** by pasting its URL.
4. **Draft release notes.** Shiplog fetches the pull requests merged since the last release and asks Claude to write customer-facing notes grouped into New, Improved and Fixed. Internal changes like CI, refactors and dependency bumps are left out.
5. **Edit and publish.** The editor shows a live preview. Publishing puts the release on `/c/your-team` right away.

## Stack

Next.js 16 (App Router, Cache Components, Server Actions), TypeScript, Tailwind CSS v4, Supabase (Postgres, Auth, Row Level Security), Anthropic API, Vitest.

## How team data is kept apart

Every row belongs to a workspace, and Postgres Row Level Security (RLS) checks membership on every query. The app talks to Supabase as the signed-in user, never with an admin key, so even a bug in the app code can't show one team's releases to another team.

| Table | Who can read | Who can write |
| --- | --- | --- |
| `workspaces` | Members | Owners rename or delete. Created only through `create_workspace()`, which also makes the creator the owner. |
| `workspace_members` | Members of that workspace | Owners can remove other members. Nobody can add themselves. |
| `repos` | Members | Members |
| `releases` | Members | Members. A release can only point at a repo in its own workspace and can't be moved to another workspace. |
| `generation_log` | Only your own rows | Insert your own rows only. No updates or deletes, so nobody can reset their daily AI limit. |

Visitors who aren't signed in can't read any table. The public changelog page calls `public_changelog(slug)`, a function that returns published releases only, never drafts.

The schema and policies are in [`supabase/migrations/20261202000000_init.sql`](supabase/migrations/20261202000000_init.sql).

### Tests that prove it

[`tests/rls.test.ts`](tests/rls.test.ts) runs the real migration on a throwaway Postgres database, signs in as three users from two teams and checks that:

- a user from another team sees zero rows and can't insert, update or delete anything in your workspace
- anonymous visitors are refused on every table
- the public changelog shows published releases only
- nobody can add themselves to a team, attach another team's repo, or move a release between workspaces
- a plain member can edit releases but can't delete the workspace
- nobody can erase or forge AI usage records

```bash
# needs a local Postgres 15+ and a database you don't mind wiping
TEST_DATABASE_URL=postgres://user:pass@localhost:5432/shiplog_test npm run test:rls
```

`npm test` runs these plus unit tests for repo URL parsing, PR selection, the Markdown renderer (including an HTML injection check) and the AI prompt.

## AI drafting

`lib/release-notes.ts` calls Claude (`claude-opus-5-5` by default, change it with `ANTHROPIC_MODEL`) with structured output, so the response is always a title and a Markdown body.

- Pull request text is wrapped in tags and treated as data, so instructions hidden in a PR description aren't followed.
- Server-side fallbacks are on. If the model declines a request, the API retries on Anthropic's recommended fallback model.
- Each user gets `DAILY_GENERATION_LIMIT` drafts per 24 hours (default 10), enforced from `generation_log`.
- The rendered notes go through a small Markdown renderer that builds React elements and never injects HTML.

## Set up your own copy

1. **Supabase.** Create a free project at [supabase.com](https://supabase.com). In the SQL Editor, paste and run `supabase/migrations/20261202000000_init.sql`.
2. **GitHub OAuth app.** On GitHub go to Settings > Developer settings > OAuth Apps > New. Set the callback URL to `https://<your-project>.supabase.co/auth/v1/callback`. In Supabase, open Authentication > Sign In / Providers > GitHub, turn it on and paste the client ID and secret.
3. **Redirect URLs.** In Supabase Authentication > URL Configuration, set the Site URL to your domain and add `http://localhost:3000/auth/callback` and `https://<your-domain>/auth/callback` to the redirect URLs.
4. **Anthropic API key.** Create one at [console.anthropic.com](https://console.anthropic.com).
5. **Environment.** Copy `.env.example` to `.env.local` and fill it in. On Vercel, add the same variables under Project Settings > Environment Variables.

```bash
npm install
npm run dev
```

Open http://localhost:3000 and click **Sign in**.

## Project layout

```
app/
  page.tsx              landing page
  login/                GitHub sign-in
  auth/callback/        OAuth code exchange
  app/                  signed-in dashboard, server actions, release editor
  c/[slug]/             public changelog (cached, refreshed on publish)
lib/
  supabase/             server client and session refresh
  github.ts             merged PR fetching
  release-notes.ts      Claude call
  markdown.tsx          safe Markdown renderer
proxy.ts                session refresh, keeps signed-out users out of /app
supabase/migrations/    schema and RLS policies
tests/                  RLS and unit tests
```

## Limits

- Public repos only. Private repos would need a GitHub App with repo permissions.
- One workspace per user and no invite screen yet. The schema already supports several members per team.
