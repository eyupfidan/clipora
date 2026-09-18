# AGENTS.md

Instructions and context for AI coding agents (Claude, Gemini, Cursor, Copilot) working on Clipora.

---

## 1. Project Overview & Tech Stack

Clipora is a self-hosted, cloud-capable note-taking, daily journaling, and IT job tracking application (Google Keep-style) with a native iOS companion app.

- **Framework**: Next.js 16 (App Router) with React 19 & TypeScript
- **Database & ORM**: PostgreSQL via Prisma Client (`lib/database/prisma.ts`, schema at `prisma/schema.prisma`)
- **Styling & UI**: Tailwind CSS, Lucide React icons, responsive desktop sidebar + mobile drawer
- **Authentication**: NextAuth.js (email/password + optional Google OAuth) for Web, Bearer token session auth (`MobileSession`) for iOS
- **Media Storage**: S3-compatible object storage (AWS S3, MinIO, Cloudflare R2) via `@aws-sdk/client-s3` (`lib/storage/`)
- **Package Manager**: `pnpm` (`pnpm-lock.yaml` is the ONLY lockfile)

---

## 2. Directory & Architecture Map

```
clipora/
├── app/
│   ├── actions/               # Server Actions (auth-actions, note-actions, journal-actions)
│   ├── api/
│   │   ├── auth/              # NextAuth route handler
│   │   ├── jobs/sync/         # Job sync trigger endpoint (rate-limited)
│   │   ├── journal-*/         # Journal media/attachment serve routes
│   │   ├── note-*/            # Note media/attachment serve routes
│   │   └── mobile/            # Mobile REST API (/auth, /notes, /journal, /jobs, /labels, /media)
│   ├── archive/               # Archived notes page
│   ├── journal/               # Daily journal calendar & entries page
│   ├── labels/                # Filter notes by label page
│   ├── trash/                 # Soft-deleted notes & permanent delete page
│   ├── work/                  # Kariyer Kapısı IT job board page
│   └── layout.tsx, page.tsx   # Root layout & active notes board
├── components/
│   ├── auth/                  # Auth forms (login, register) & shared auth UI
│   ├── jobs/                  # JobCard, JobsBoard, JobsPagination
│   ├── journal/               # JournalCalendar, JournalEditor, JournalCard
│   ├── layout/                # Sidebar, Navbar, MobileDrawer, SearchBar
│   ├── notes/                 # Note cards, board layout, editor modal, color picker
│   ├── providers/             # LanguageProvider, SessionProvider
│   └── ui/                    # Base modals, dialogs, buttons, empty states
├── lib/
│   ├── auth/                  # Web auth options, password hashing, mobile auth helpers
│   ├── database/              # prisma.ts (shared singleton PrismaClient)
│   ├── i18n/                  # Language registry & 10 locale files (/locales/<code>.ts)
│   ├── jobs/                  # Source scraping, background sync, queries, proxies, rate limits
│   ├── journal/               # Journal CRUD helpers & date parsing
│   ├── mobile/                # Mobile response formatting & token verification
│   ├── notes/                 # Note mutations, queries, default labels, trash logic
│   └── storage/               # S3/local file upload, signed URLs, deletion
├── prisma/                    # schema.prisma & SQL migrations
├── types/                     # Shared TypeScript definitions (note, journal, jobs, next-auth)
└── ios/                       # Native iOS companion app (Swift / SwiftUI)
```

---

## 3. Package Manager & CLI Commands

Always use `pnpm`. If unavailable, use `corepack pnpm`. Never introduce `npm` or `yarn` lockfiles.

```bash
pnpm install              # Install dependencies
pnpm dev                  # Run local development server
pnpm build                # Production build
pnpm lint                 # Run linter (Oxlint) checks
pnpm prisma generate      # Regenerate Prisma Client (required after schema edits)
pnpm prisma migrate dev   # Create and run migrations in development
```

---

## 4. Subsystem Rules & Implementation Guidelines

### A. Notes System
- **Soft Deletion**: Never hard-delete notes during standard workflows. Set `isDeleted = true`. Only delete permanently from the Trash view (`/trash`).
- **Archiving & Pinning**: Active home notes must have `isDeleted = false` and `isArchived = false`. Display `isPinned = true` notes before unpinned notes.
- **Validation**: Notes must have either a title or content. Never save empty notes.
- **Labels**: Scoped to `userId`. Unique per `[userId, name]`. Connect via `NoteLabel` join table. Never create duplicate or empty labels.

### B. Daily Journal System (`/journal`)
- **Key Constraint**: `[userId, entryDate]` is unique (`entryDate` format: `YYYY-MM-DD`). Each user has at most one journal entry per day.
- **Media**: Photos and file attachments link to `JournalEntryImage` and `JournalEntryAttachment`, stored in S3/storage.

### C. Jobs Board (`/work` - Kariyer Kapısı IT Listings)
- **Source Scraping (`lib/jobs/source.ts`)**: Scrapes active IT listings from Kariyer Kapısı in a single request. Filters IT relevancy locally in JavaScript using Turkish case-folding (`.toLocaleLowerCase("tr-TR")`) on title, department, and employment type.
- **Safe Sync (`lib/jobs/sync.ts`)**:
  - Never wipe the database if the remote fetch returns empty or times out.
  - Delete stale listings (`lastSeenAt < startedAt`) ONLY when the fetch successfully returned active listings (`listings.length > 0`).
- **Database Query (`lib/jobs/queries.ts`)**: Queries active listings (`endDate >= now` or `null`) with pagination and search filtering.
- **Rate Limit (`app/api/jobs/sync/route.ts`)**: 60-second window to prevent abuse on manual refresh.

### D. Mobile REST API (`/api/mobile/*`)
- Endpoints use Bearer token authorization: `Authorization: Bearer <token>`.
- Token is hashed (`hashMobileToken`) and validated against the `MobileSession` table.
- All returned entities must be scoped strictly to the authenticated `user.id`.

### E. Storage & Media
- Files are stored via `lib/storage/`. Controlled by `STORAGE_DRIVER` (`"s3"` vs local).
- Endpoints serving media (`/api/note-attachments/[id]`, `/api/journal-images/[id]`, etc.) must authenticate user ownership before streaming.

### F. Internationalization (i18n)
- 10 supported languages: `en` (default), `tr`, `de`, `es`, `fr`, `ar`, `ru`, `pt`, `hi`, `zh`.
- Language stored in `localStorage` and `keep-notes-language` cookie.
- Source keys defined in `lib/i18n/locales/en.ts`. Any new key must satisfy `TranslationDictionary` in all 10 locales.
- Turkish strings must always use proper Turkish letters (`ç`, `ğ`, `ı`, `İ`, `ö`, `ş`, `ü`).

---

## 5. PostgreSQL & Turkish Locale Considerations

- In PostgreSQL default collations, `ILIKE` on `'bilişim'` does NOT match uppercase `'BİLİŞİM'` because dotted `İ` does not ASCII-fold to `i`.
- Prefer filtering Turkish text in application code using `toLocaleLowerCase("tr-TR")` before saving to DB, or construct explicit character variations when querying.

---

## 6. Development & Verification Checklist

After any meaningful code change, always run:
1. `pnpm lint` — must pass cleanly without lint errors.
2. If `prisma/schema.prisma` was modified: run `pnpm prisma generate`.
3. `pnpm build` — ensure TypeScript and Next.js build succeed.

**Forbidden Practices**:
- Do not commit `.env`, credentials, or database dumps.
- Do not commit `.next` or build artifacts.
- Do not refactor unrelated files outside the user's explicit request.
