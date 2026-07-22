<div align="center">

# Clipora

**A self-hosted note-taking app inspired by Google Keep**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-38B2AC?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![pnpm](https://img.shields.io/badge/pnpm-9-F69220?logo=pnpm&logoColor=white)](https://pnpm.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Create, organize, search, archive, and manage private notes in a clean responsive workspace powered by Next.js App Router, Auth.js, Server Actions, Prisma, and PostgreSQL.

[Features](#features) &middot; [Tech Stack](#tech-stack) &middot; [Local Development](#local-development) &middot; [Docker](#docker)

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
S3_ENDPOINT="https://s3.example.com"
S3_REGION="us-east-1"
S3_BUCKET="clipora"
S3_ACCESS_KEY_ID=""
S3_SECRET_ACCESS_KEY=""
S3_FORCE_PATH_STYLE="true"
```

Google OAuth is optional. If `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are empty, Google sign-in is disabled.

Uploads use local storage by default. Set `STORAGE_DRIVER="s3"` and configure the `S3_*` values to store note images, generated thumbnails, and file attachments in an S3-compatible service such as RustFS. The bucket is created automatically when the credentials permit it.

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
lib/          Auth, database, notes, and i18n helpers
prisma/       Prisma schema and migrations
types/        Shared TypeScript types
```

## License

MIT
