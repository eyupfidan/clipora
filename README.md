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

[Features](#features) · [Quick Start](#quick-start) · [Project Structure](#project-structure) · [Routes](#routes) · [License](#license)

</div>

---

## Overview

Clipora is a production-oriented, local-first note-taking application with account-based access. Notes persist in SQLite through Prisma and are scoped to the signed-in user.

The app includes email/password authentication, optional Google OAuth, sign-out, password reset tokens, and a public localized landing page for signed-out visitors. It does not include remote synchronization; everything runs against your local database.

## Features

| Category | Capabilities |
| --- | --- |
| **Notes** | Create, edit, pin, archive, soft-delete, restore, and permanently delete |
| **Organization** | Labels, label filtering, search across titles and content |
| **Auth** | Email/password accounts, optional Google sign-in, sign-out, forgot/reset password flow |
| **Landing** | Public localized landing page with login and registration links |
| **Presentation** | Pastel Keep-style colors, grid and list layouts, pinned notes first |
| **UI/UX** | Responsive header, collapsible sidebar, mobile drawer, modal editing |
| **i18n** | 10 languages with English as default across the app and landing page |
| **Stack** | Server Actions, Prisma ORM, subtle animations with reduced-motion support |

Supported languages: English, Turkish, Spanish, French, German, Arabic, Hindi, Chinese, Portuguese, and Russian.

## Tech Stack

- **Framework:** Next.js 16 App Router
- **Language:** TypeScript
- **UI:** React 19, Tailwind CSS, lucide-react
- **Auth:** NextAuth/Auth.js, Prisma Adapter, bcryptjs, Google OAuth
- **Data:** Prisma ORM, SQLite
- **Mutations:** Server Actions
- **Package manager:** pnpm 9

## Requirements

- **Node.js** 20 or newer
- **pnpm** 9 or newer

## Quick Start

### 1. Clone and install

```bash
git clone https://github.com/your-username/clipora.git
cd clipora
pnpm install
```

### 2. Configure environment

Copy the example env file and point Prisma at a local SQLite database:

```bash
cp .env.example .env
```

```env
DATABASE_URL="file:./dev.db"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="change-this-dev-secret"
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
```

Google OAuth is optional. If `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are empty, the Google sign-in section is hidden and email/password auth remains available.

For local Google OAuth development, add this callback URL in Google Cloud Console:

```text
http://localhost:3000/api/auth/callback/google
```

### 3. Set up the database

```bash
pnpm prisma migrate dev
pnpm prisma generate
```

### 4. Run the dev server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Docker / Dokploy

The repository includes a production Docker setup that works with Dokploy's Docker Compose deployment flow. SQLite is stored in the named `clipora-data` volume at `/app/data/clipora.db`, and Prisma migrations run automatically when the container starts.

For a local Docker run:

```bash
docker compose up --build
```

For Dokploy, deploy the repository with the included `docker-compose.yml` and set these environment variables:

```env
NEXTAUTH_URL="https://your-domain.example"
NEXTAUTH_SECRET="replace-with-a-long-random-secret"
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
```

Google OAuth is optional. If enabled, add this callback URL in Google Cloud Console:

```text
https://your-domain.example/api/auth/callback/google
```

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm build` | Create a production build |
| `pnpm start` | Serve the production build |
| `pnpm lint` | Run ESLint |
| `pnpm prisma migrate dev` | Apply database migrations |
| `pnpm prisma generate` | Regenerate Prisma Client after schema changes |

## Project Structure

```text
app/
  actions/
    auth-actions.ts          Server Actions for registration and password reset
    note-actions.ts          Server Actions for note mutations
  api/auth/[...nextauth]/    Auth.js route handler
  auth/                      Login, register, forgot password, reset password
  page.tsx                   Landing page when signed out; active notes when signed in
  archive/page.tsx           Archived notes
  trash/page.tsx             Deleted notes
  labels/[label]/page.tsx    Label-filtered notes
components/
  auth/
    forms/                   Login, registration, and password forms
    ui/                      Shared auth panels and buttons
  landing/                   Public localized landing page
  layout/                    App shell, header, sidebar
  notes/
    board/                   Notes board orchestration
    cards/                   Note cards, previews, and linked content
    controls/                Color, label, and note toolbar controls
    editor/                  Note editor, modal, and checklist editor
  providers/                 Language context
  ui/                        Empty state, masonry grid
lib/
  auth/
    config.ts                Auth.js configuration and providers
    current-user.ts          Session helpers for protected data access
    legacy-data.ts           Existing local note transfer helper
  database/
    prisma.ts                Prisma Client singleton
  notes/
    colors.ts                Note color palette
    link-preview.ts          Safe link metadata fetching
    note-content.ts          Checklist and link content helpers
    queries.ts               Note and label query helpers
  i18n/
    index.ts                 Language metadata and translation registry
    types.ts                 Translation key and dictionary contracts
    locales/                 One translation file per supported language
prisma/
  schema.prisma              Database schema
proxy.ts                     Protected route middleware
types/
  next-auth.d.ts             Auth session type augmentation
  note.ts                    Shared TypeScript types
```

## Routes

| Route | Description |
| --- | --- |
| `/` | Public landing page when signed out; active notes when signed in |
| `/auth/login` | Email/password login and Google sign-in when configured |
| `/auth/register` | Create an email/password account |
| `/auth/forgot-password` | Prepare a password reset link |
| `/auth/reset-password` | Set a new password with a reset token |
| `/archive` | Archived notes with unarchive actions |
| `/trash` | Deleted notes with restore and permanent delete |
| `/labels/[label]` | Notes filtered by label |

`/archive`, `/trash`, `/labels/[label]`, and link-preview API requests are protected. Signed-out users are redirected to `/auth/login`.

## Data Model

```prisma
model User {
  id           String
  email        String?
  passwordHash String?
  accounts     Account[]
  sessions     Session[]
  notes        Note[]
  labels       Label[]
}

model Note {
  id         String
  userId     String
  title      String
  content    String
  color      String
  isPinned   Boolean
  isArchived Boolean
  isDeleted  Boolean
  createdAt  DateTime
  updatedAt  DateTime
  labels     NoteLabel[]
}

model Label {
  id        String
  userId    String
  name      String
  createdAt DateTime
  notes     NoteLabel[]
}

model NoteLabel {
  noteId  String
  labelId String
}

model PasswordResetToken {
  token     String
  userId    String
  expiresAt DateTime
}
```

Existing notes from the pre-auth local database are assigned to a legacy local user by migration, then transferred to the first real account created through registration or Google sign-in.

## Validation Rules

- Empty notes are not saved; a note must have a title or content
- Empty label names are rejected
- Duplicate label names are blocked per user by the database
- Deleted notes are hidden from active lists
- Archived notes are hidden from the home page
- Pinned notes always appear above other active notes
- Note and label queries are scoped to the signed-in user

## Internationalization

The default language is English. The language switcher persists the selection in both `localStorage` and the `keep-notes-language` cookie so server-rendered pages reflect the choice immediately after refresh.

Landing page copy, navigation labels, note UI, empty states, and actions are translated for all supported languages. Each language lives in `lib/i18n/locales/`; English defines the source key set and TypeScript requires every other locale to provide the same keys.

## Auth Notes

- Email/password registration hashes passwords with bcrypt.
- Google sign-in appears only when Google OAuth env values are configured.
- Forgot password currently creates a local reset token and shows the reset link in the UI. No email provider is wired by default.
- NextAuth sessions use JWT strategy while account data persists through Prisma.

## License

This project is licensed under the [MIT License](LICENSE).
