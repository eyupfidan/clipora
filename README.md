<div align="center">

# Clipora

**A local-first note-taking app inspired by Google Keep**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-38B2AC?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![pnpm](https://img.shields.io/badge/pnpm-9-F69220?logo=pnpm&logoColor=white)](https://pnpm.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Create, organize, search, archive, and manage private notes in a clean responsive workspace powered by Next.js App Router, Auth.js, Server Actions, Prisma, and SQLite.

[Features](#features) &middot; [Tech Stack](#tech-stack) &middot; [Local Development](#local-development) &middot; [Docker](#docker) &middot; [Dokploy Deployment](#dokploy-deployment)

</div>

---

## Features

- Email/password authentication with optional Google OAuth
- Create, edit, pin, archive, restore, and permanently delete notes
- Label management and label-based filtering
- Search across note titles and content
- Grid and list note layouts
- Responsive desktop sidebar and mobile drawer
- Internationalized UI with multiple supported languages
- SQLite persistence through Prisma

## Tech Stack

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS
- Auth.js / NextAuth
- Prisma ORM
- SQLite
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
DATABASE_URL="file:./dev.db"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="change-this-secret"
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
```

Google OAuth is optional. If `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are empty, Google sign-in is disabled.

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

The production container stores SQLite data in the `clipora-data` volume at:

```text
/app/data/clipora.db
```

Prisma migrations are applied automatically when the container starts.

## Dokploy Deployment

Deploy the repository using the included `docker-compose.yml`.

Set these environment variables in Dokploy:

```env
NEXTAUTH_URL="https://your-domain.example"
NEXTAUTH_SECRET="replace-with-a-long-random-secret"
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
```

If Google OAuth is enabled, configure this callback URL in Google Cloud Console:

```text
https://your-domain.example/api/auth/callback/google
```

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
lib/          Auth, database, notes, and i18n helpers
prisma/       Prisma schema and migrations
types/        Shared TypeScript types
```

## License

MIT
