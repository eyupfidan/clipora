# AGENTS.md

This file provides instructions for AI coding agents working on this repository.

## Project Summary

Clipora is a self-hosted Google Keep-style note application built with Next.js App Router, TypeScript, Prisma, PostgreSQL, Tailwind CSS, Auth.js, and Server Actions.

The application uses account-based access with email/password authentication and optional Google OAuth. Notes and labels are scoped to the signed-in user. It does not include remote synchronization.

## Package Manager

Use `pnpm` for all package operations.

Preferred commands:

```bash
pnpm install
pnpm dev
pnpm build
pnpm lint
pnpm prisma migrate dev
pnpm prisma generate
```

If `pnpm` is unavailable in the current shell, use Corepack:

```bash
corepack pnpm install
corepack pnpm build
```

Do not introduce `npm` or `yarn` lockfiles. Keep `pnpm-lock.yaml` as the only package lockfile.

## Architecture Guidelines

- Use Next.js App Router conventions.
- Prefer Server Actions for mutations unless a route handler is clearly more appropriate.
- Keep Prisma access inside `lib/` helpers or server-only actions. The shared Prisma Client lives in `lib/database/prisma.ts`.
- Keep reusable UI in `components/`, grouped by feature and responsibility.
- Keep auth forms in `components/auth/forms/` and shared auth UI in `components/auth/ui/`.
- Keep note components in the matching `components/notes/board/`, `cards/`, `controls/`, or `editor/` directory.
- Keep auth helpers in `lib/auth/` and note helpers in `lib/notes/`.
- Keep shared TypeScript types in `types/`.
- Keep language metadata and the translation registry in `lib/i18n/index.ts`.
- Keep each language's UI strings in its own `lib/i18n/locales/<code>.ts` file.
- Do not add new authentication providers or change user-account behavior unless explicitly requested.

## Database Guidelines

- Prisma schema lives in `prisma/schema.prisma`.
- PostgreSQL is configured through `DATABASE_URL`.
- Notes are soft-deleted with `isDeleted`; do not hard-delete except through the permanent delete flow.
- Archived notes use `isArchived`.
- Pinned notes use `isPinned`.
- Labels are stored separately and connected through `NoteLabel`.

## UI Guidelines

- Preserve the Google Keep-inspired visual direction: simple, quiet, card-based, and responsive.
- Keep desktop sidebar and mobile drawer behavior working independently.
- Maintain accessible labels for icon-only buttons.
- Use lucide-react icons for toolbar and navigation actions.
- Keep animations subtle and respect `prefers-reduced-motion`.
- Avoid large unrelated redesigns when implementing feature fixes.

## Internationalization

- English is the default language.
- The current language is stored in both `localStorage` and the `keep-notes-language` cookie.
- When adding new UI text, define the source key in `lib/i18n/locales/en.ts` and add it to every locale. The `TranslationDictionary` contract must remain satisfied.
- Turkish translations must use proper Turkish characters such as `ç`, `ğ`, `ı`, `İ`, `ö`, `ş`, and `ü`.

## Validation Rules

Preserve these application rules:

- Do not save empty notes.
- A note must have a title or content.
- Do not allow empty label names.
- Do not create duplicate labels.
- Do not show deleted notes in normal lists.
- Do not show archived notes on the home page.
- Display pinned notes before other active notes.

## Verification

After meaningful changes, run:

```bash
pnpm lint
pnpm build
```

If Prisma schema or generated client behavior changes, also run:

```bash
pnpm prisma generate
```

For database schema changes, create a migration with:

```bash
pnpm prisma migrate dev
```

## Development Notes

- Do not commit generated `.next` output.
- Do not commit database dumps or environment files containing credentials unless explicitly requested.
- Keep changes focused and avoid unrelated refactors.
- Prefer small, explicit components over broad abstractions.
