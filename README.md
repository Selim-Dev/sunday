# Sunnyday Workspace

A private, premium CRM & work-management platform for enterprise sales teams — leads, contacts,
accounts, a visual opportunity pipeline, tasks & activities, notes & attachments, approvals,
dashboards, notifications, audit log, and admin configuration. Bilingual EN/AR with full RTL.

Native, self-contained stack — no external CRM dependency:

- **Next.js** (App Router) · **TypeScript**
- **MongoDB** + **Mongoose**
- **TanStack Query** · **TanStack Table**
- **Tailwind CSS** · **shadcn/ui** (Base UI)
- **Auth.js** (credentials + JWT) · role-based access control
- Feature-Driven Development structure

## Getting started

```bash
# 1. Configure environment (never commit secrets)
cp .env.example .env.local
#   then set MONGODB_URI and AUTH_SECRET (openssl rand -base64 32)

# 2. Install
npm install

# 3. Seed demo data (roles, users, leads, accounts, contacts, opportunities)
npm run seed

# 4. Run
npm run dev          # http://localhost:3000
```

### Demo logins

All seeded users share the password `Password123!`:

| Email | Role |
|---|---|
| `admin@sunnyday.app` | Admin |
| `manager@sunnyday.app` | Sales Manager |
| `sara@sunnyday.app` | Sales User |
| `exec@sunnyday.app` | Executive |
| `viewer@sunnyday.app` | Viewer |

## Scripts

- `npm run dev` — development server
- `npm run build` / `npm start` — production build & serve
- `npm run seed` — reset & seed demo data
- `npm run lint` — lint

## Environment

All configuration is via environment variables (see `.env.example`). The MongoDB connection
string is read **only** from `MONGODB_URI` and must never be hard-coded. Multi-document
transactions (lead conversion, merge) require a replica set — MongoDB Atlas works out of the box;
for a local Docker Mongo, run it as a single-node replica set (`--replSet rs0`).

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | Database connection (only source of the URI) |
| `AUTH_SECRET` | 32+ char session signing key (`openssl rand -base64 32`) |
| `SESSION_MAX_AGE` | Session lifetime (seconds) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob token for attachment uploads (auto-injected on Vercel) |
| `RESEND_API_KEY` | Resend key for password-reset email — optional; without it the reset URL is logged to the server console |
| `EMAIL_FROM` | From address for transactional email |
| `CRON_SECRET` | Bearer token guarding the follow-up cron route |
| `NEXT_PUBLIC_APP_URL` | Absolute base URL used in email links |

## Deploying to Vercel

1. Import the repo and set the env vars above in **Project → Settings → Environment Variables**.
2. Connect a **Blob store** (Storage tab) so `BLOB_READ_WRITE_TOKEN` is injected for uploads.
3. Add a **Resend** API key (and verified `EMAIL_FROM` domain) to enable self-serve password reset.
4. Set `CRON_SECRET`; `vercel.json` registers a daily cron (`07:00 UTC`) hitting
   `/api/cron/followups`, which turns due/overdue leads & tasks into in-app notifications.
5. Use an Atlas connection string for `MONGODB_URI` (replica set → transactions work).

## Security checklist (before pilot)

- [ ] **Rotate the shared Atlas credential** and provision a dedicated least-privilege DB user.
- [ ] Serve over HTTPS; set a strong unique `AUTH_SECRET`.
- [ ] Confirm uploads are mime/size validated and served only to authorized users.
- [ ] Verify RBAC per role (own/team/all scope) with the seeded accounts.
- [ ] Keep `.env.local` out of version control (already gitignored).
- [ ] Note: password reset rotates the credential and burns outstanding reset tokens; already-issued
      JWT sessions are stateless and expire within `SESSION_MAX_AGE` (lower it for stricter cutover).
      Add an external rate limiter (e.g. Upstash) in front of the auth routes for production scale.

## Project structure

- `src/features/<feature>/` — vertical slices (`model/`, `schema`, `api/`, `hooks/`, `components/`)
- `src/components/ui` — shadcn primitives · `src/components/shared` — cross-feature composites
- `src/lib` — db, auth, rbac, audit, timeline, notify, i18n, utils
- `src/server` — session, action wrapper, guards, seed
- `src/config` — env, navigation, status tones, RBAC matrix
- `app/` — routing only (thin)
