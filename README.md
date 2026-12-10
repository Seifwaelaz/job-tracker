# Job Tracker

[![CI](https://github.com/Seifwaelaz/job-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/Seifwaelaz/job-tracker/actions/workflows/ci.yml)

Track job applications from wishlist to offer. A full-stack TypeScript app built with
**Next.js 16 (App Router, Cache Components)**, **PostgreSQL** and **Drizzle ORM**, deployed
on **Vercel** through a GitHub Actions pipeline.

**Live demo:** https://job-tracker-eta-ivory.vercel.app

![Dashboard](docs/dashboard.png)

## Features

- Email/password accounts with server-side sessions
- Create, edit and delete applications (company, role, salary range, link, notes)
- Status pipeline (wishlist → applied → interviewing → offer / rejected / withdrawn) with a
  **timeline** of every status change. The "applied on" date follows the status: wishlist
  jobs have none, and a job gets today's date when it's added as applied or leaves the
  wishlist.
- Dashboard with counts per status, a response-rate metric, status filters and search
- Accessible forms with server-side validation that keep user input on error

## Tech stack

| Layer      | Choice                                                         |
| ---------- | -------------------------------------------------------------- |
| Framework  | Next.js 16: Server Components, Server Actions, Proxy           |
| Language   | TypeScript (strict)                                            |
| Database   | PostgreSQL (Neon in production, PGlite for local dev/tests)    |
| ORM        | Drizzle ORM + drizzle-kit SQL migrations                       |
| Validation | Zod on the server; forms display its errors                    |
| Styling    | Tailwind CSS v4                                                |
| Testing    | Vitest (unit + integration), Playwright (end-to-end)           |
| CI/CD      | GitHub Actions → Vercel (preview per PR, production on `main`) |
| Tooling    | ESLint, Prettier, simple-git-hooks + lint-staged, Dependabot   |

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|request| P[proxy.ts<br/>optimistic cookie check]
  P --> RSC[Server Components<br/>pages & layouts]
  B -->|form submit| SA[Server Actions]
  RSC --> AUTH[server/auth.ts<br/>requireUser]
  SA --> AUTH
  AUTH --> REPO[server/repositories<br/>users · applications]
  RSC --> REPO
  SA --> REPO
  REPO --> DB[(PostgreSQL)]
```

```
src/
├─ app/
│  ├─ (auth)/            login, signup + auth Server Actions
│  ├─ (app)/             authenticated area: dashboard, applications CRUD
│  └─ api/health/        health check used by the deploy smoke test
├─ server/
│  ├─ db/                schema, driver selection, Next-aware accessor
│  ├─ repositories/      all SQL; plain functions taking (db, userId, ...)
│  └─ auth.ts            sessions + requireUser() (the data access layer)
├─ lib/                  validation, formatting, shared constants
└─ proxy.ts              redirects signed-out users away from app routes
tests/
├─ unit/                 pure functions
├─ integration/          repositories against a real Postgres (PGlite)
└─ e2e/                  Playwright against a production build
```

## Design decisions

**Repositories take `db` and `userId` as arguments.** Every query is scoped to the signed-in
user in one place, which prevents insecure direct object references (one user guessing another
user's ids). Because the repositories don't import Next.js, they can be integration-tested
directly. There's a test that checks user B cannot read, update or delete user A's data.

**Real Postgres in tests, no mocks.** Integration tests run against
[PGlite](https://pglite.dev), Postgres compiled to WASM, so they need no Docker or external
services and run identically on a laptop and in CI. This caught a real bug during development:
Drizzle renders select-list columns unqualified, so a correlated subquery silently compared
`events.id` with itself. A mocked database would never have shown that. A separate CI job
applies the migrations to a real `postgres:17` container as well.

**Database sessions with hashed tokens.** The cookie holds a random 256-bit token, and the
`sessions` table stores only its SHA-256 hash, so a leaked database dump can't be replayed as
live sessions. Sessions can be revoked server-side (logout deletes the row), which stateless JWTs
can't do. Passwords use bcrypt, and login takes the same time whether or not the email exists.

**Defense in depth for auth.** `proxy.ts` does a cheap cookie-presence redirect (it runs on
every request and prefetch, so it never touches the database). The real check is
`requireUser()`, which validates the session against the database in every page and every
Server Action, because Server Actions are public HTTP endpoints.

**An append-only `application_events` table.** Status changes are written in the same
transaction as the update (with `SELECT … FOR UPDATE` to avoid recording a stale previous
status). That gives the timeline, and lets the response-rate metric count an application that
was rejected _after_ an interview as a response.

**Cache Components.** Static shells (header, page chrome) are prerendered, and anything that
reads cookies or the database streams in behind `<Suspense>`. All database access goes through
`getDb()`, which calls `await io()` so user data is never baked into a prerendered page.

## Getting started

Requires Node.js 24 (see `.nvmrc`). No database setup needed.

```bash
npm install
npm run dev          # http://localhost:3000, uses a local PGlite database in ./.pglite
```

To use a real Postgres instead:

```bash
docker compose up -d
cp .env.example .env.local   # and uncomment the DATABASE_URL line
npm run db:migrate
npm run dev
```

### Scripts

| Script                               | What it does                                   |
| ------------------------------------ | ---------------------------------------------- |
| `npm run check`                      | lint + typecheck + format check + tests        |
| `npm test` / `npm run test:coverage` | unit + integration tests (coverage thresholds) |
| `npm run test:e2e`                   | Playwright against `next start` (build first)  |
| `npm run db:generate`                | generate a SQL migration from schema changes   |
| `npm run db:migrate`                 | apply migrations to `DATABASE_URL`             |
| `npm run db:studio`                  | browse the database with Drizzle Studio        |

A pre-commit hook runs ESLint and Prettier on staged files.

## CI/CD

```mermaid
flowchart LR
  PR[Pull request] --> CI
  M[Push to main] --> CI
  subgraph CI [CI workflow]
    Q[lint · typecheck · format]
    T[unit + integration<br/>coverage gate]
    MG[migrations on<br/>postgres:17]
    E[Playwright e2e]
  end
  CI -->|PR, green| PV[Vercel preview<br/>+ smoke test<br/>+ PR comment]
  CI -->|main, green| MIG[migrate prod DB] --> PROD[Vercel production] --> S[smoke test /api/health]
```

- **CI** (`.github/workflows/ci.yml`) runs four parallel jobs. One of them fails if the schema
  changed without a committed migration.
- **Deploy** (`.github/workflows/deploy.yml`) runs only after CI succeeds for that commit.
  Migrations run before the new version goes live, so they must stay backward compatible with
  the running version (expand, then contract).
- Vercel's own Git deployments are disabled in `vercel.json`, so every deploy goes through the
  pipeline.

### Deploying your own copy

1. Create a Vercel project and add a Neon Postgres database from the Vercel Marketplace. This
   sets `DATABASE_URL` for the project.
2. Run `npx vercel link` locally, then take `orgId` and `projectId` from `.vercel/project.json`.
3. Add these GitHub repository secrets:

   | Secret                            | Purpose                                                                        |
   | --------------------------------- | ------------------------------------------------------------------------------ |
   | `VERCEL_TOKEN`                    | Vercel access token                                                            |
   | `VERCEL_ORG_ID`                   | from `.vercel/project.json`                                                    |
   | `VERCEL_PROJECT_ID`               | from `.vercel/project.json`                                                    |
   | `DATABASE_URL`                    | production Postgres URL (used for migrations)                                  |
   | `PREVIEW_DATABASE_URL`            | optional, separate database for previews                                       |
   | `VERCEL_AUTOMATION_BYPASS_SECRET` | lets the smoke test reach protected previews (Project → Deployment Protection) |

4. Push to `main`.

## What I'd add next

- Rate limiting on login and signup (e.g. Upstash Redis)
- Email verification and password reset
- Kanban board view with drag-and-drop status changes
- CSV import/export
