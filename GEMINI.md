# GEMINI.md

Gemini & Antigravity workspace instructions for Clipora.
Mirrors the system guidelines defined in `AGENTS.md`.

---

## 1. Project Overview & Tech Stack

Clipora is a self-hosted Google Keep-style note application with daily journaling, Kariyer Kapısı IT job tracking, and an iOS companion app.

- **Framework**: Next.js 16 (App Router), React 19, TypeScript
- **Database & ORM**: PostgreSQL via Prisma Client (`lib/database/prisma.ts`, `prisma/schema.prisma`)
- **Styling**: Tailwind CSS, Lucide React icons
- **Auth**: NextAuth.js (email/password, Google OAuth) for Web, Bearer token auth (`MobileSession`) for iOS
- **Media**: S3-compatible storage via `@aws-sdk/client-s3` (`lib/storage/`)
- **Package Manager**: `pnpm` (`pnpm-lock.yaml` is the only lockfile)

---

## 2. Directory Structure

```
clipora/
├── app/                  # App Router: pages, server actions (/actions), API routes (/api)
├── components/           # Feature UI (notes, journal, jobs, auth, layout, ui)
├── lib/                  # Backend helpers (auth, database, i18n, jobs, journal, mobile, notes, storage)
├── prisma/               # schema.prisma & SQL migrations
├── types/                # Shared TypeScript types
└── ios/                  # Native Swift companion app
```

---

## 3. Standard Commands

Use `pnpm` (or `corepack pnpm`):

```bash
pnpm install              # Install dependencies
pnpm dev                  # Run dev server
pnpm build                # Build production bundle
pnpm lint                 # Run linter (Oxlint)
pnpm prisma generate      # Generate Prisma client
pnpm prisma migrate dev   # Apply DB migrations
```

---

## 4. Key Rules for Agents

- **Notes**: Soft delete via `isDeleted = true`. Pinned notes (`isPinned = true`) appear first. Never save empty notes.
- **Journal**: `[userId, entryDate]` is unique per day. Media attachments handled via S3 storage.
- **Jobs Board (`/work`)**: IT jobs from Kariyer Kapısı. Never wipe database listings on fetch failure/timeout. Filter with Turkish case sensitivity (`.toLocaleLowerCase("tr-TR")`). Rate limited with 60-second window.
- **Mobile API**: Bearer tokens validated against `MobileSession.tokenHash`. Scoped strictly to authenticated user.
- **i18n**: 10 languages (`en`, `tr`, `de`, `es`, `fr`, `ar`, `ru`, `pt`, `hi`, `zh`). Source keys in `lib/i18n/locales/en.ts`. Turkish strings must preserve Turkish characters (`ç`, `ğ`, `ı`, `İ`, `ö`, `ş`, `ü`).
- **PostgreSQL**: Standard `ILIKE` fails on Turkish dotted `İ` vs `i`. Normalize in JavaScript using `tr-TR` locale.

---

## 5. Verification

Always run `pnpm lint` and verify typecheck before completing tasks. Never commit `.env`, secrets, database dumps, or `.next` artifacts.
