<div align="center">

<img src="docs/readme-banner.png" alt="Clipora" width="100%">

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-38B2AC?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![pnpm](https://img.shields.io/badge/pnpm-9-F69220?logo=pnpm&logoColor=white)](https://pnpm.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Create, organize, search, archive, and manage private notes and daily journal entries in a clean responsive workspace powered by Next.js App Router, Auth.js, Server Actions, Prisma, and PostgreSQL.

[Features](#features) &middot; [Tech Stack](#tech-stack) &middot; [Local Development](#local-development) &middot; [Docker](#docker)

</div>

---

## Features

- Email/password authentication with optional Google OAuth
- Create, edit, pin, archive, restore, and permanently delete notes
- Sortable note checklists with separate active and completed groups, collapsible completed items, and inline completion controls on note cards
- Localized note timestamps that show the last edit time and expose the original creation date
- Label management with per-label note counts and label-based filtering
- Optional home-page visibility for labeled notes; removing the last label automatically returns a note to the home page
- A personal journal grouped into monthly cards with one rich entry per calendar day
- Journal entries with images, file attachments, colors, link previews, and sortable checklists
- Note and journal image uploads, file attachments, and drag-and-drop support
- Search across note titles and content
- Grid and list note layouts
- Responsive desktop sidebar and mobile drawer
- Light, dark, and system appearance preferences scoped to the authenticated workspace while public pages remain in light mode
- Internationalized UI with multiple supported languages
- PostgreSQL persistence through Prisma

## Tech Stack

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS
- Auth.js / NextAuth
- Prisma ORM
- PostgreSQL
- pnpm

## Requirements

- Node.js 20 or newer
- pnpm 9 or newer

## Environment Variables

Create a `.env` file from `.env.example`:

```bash
cp .env.example .env
```

```env
DATABASE_URL="postgresql://clipora_user:change-me@localhost:5432/clipora"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="change-this-secret"
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
STORAGE_DRIVER="local"
S3_ENDPOINT="https://<ACCOUNT_ID>.r2.cloudflarestorage.com"
S3_REGION="auto"
S3_BUCKET="clipora"
S3_ACCESS_KEY_ID=""
S3_SECRET_ACCESS_KEY=""
S3_FORCE_PATH_STYLE="true"
```

Google OAuth is optional. If `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are empty, Google sign-in is disabled.

Uploads use local storage by default. Set `STORAGE_DRIVER="s3"` and configure the `S3_*` values to store note and journal images, generated thumbnails, and file attachments in an S3-compatible service such as Cloudflare R2, MinIO, or RustFS. For Cloudflare R2, use the account endpoint without the bucket name, `S3_REGION="auto"`, and an API token with Object Read & Write access scoped to the bucket. Keep the bucket private: media is served through authenticated routes. The bucket is created automatically when the credentials permit it.

## Local Development

```bash
pnpm install
pnpm prisma migrate dev
pnpm prisma generate
pnpm dev
```

The app will be available at:

```text
http://localhost:3000
```

## Docker

Build and run the application with Docker Compose:

```bash
docker compose up --build
```

Set `DATABASE_URL` to a PostgreSQL instance reachable from the container. Prisma migrations run automatically when the container starts.

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm build` | Create a production build |
| `pnpm start` | Start the production server |
| `pnpm lint` | Run ESLint |
| `pnpm prisma migrate dev` | Apply migrations in development |
| `pnpm prisma generate` | Generate Prisma Client |

## Project Structure

```text
app/          App Router pages, API routes, and Server Actions
components/   Reusable UI and feature components
lib/          Auth, database, notes, journal, storage, and i18n helpers
prisma/       Prisma schema and migrations
types/        Shared TypeScript types
ios/          Native SwiftUI iPhone and iPad application
```

## Mobile API

The native iOS client uses the authenticated JSON API under `/api/mobile`. Mobile sessions use revocable 30-day Bearer tokens whose raw values are kept in the iOS Keychain and whose SHA-256 hashes are stored in PostgreSQL. See [`ios/MOBILE_API.md`](ios/MOBILE_API.md) for endpoints and deployment instructions.

## License

MIT
