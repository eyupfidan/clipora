import { getSiteUrl } from "@/lib/seo/site";

export function GET() {
  const baseUrl = getSiteUrl().toString().replace(/\/$/, "");
  const content = `# Clipora

> Clipora is a calm, private, Google Keep-inspired note-taking application that can be self-hosted for free with Docker and PostgreSQL.

Clipora supports account-scoped notes, checklists, image and file attachments, labels with note counts and home-page visibility controls, search, pinning, archive, trash, colors, and a monthly journal with one rich entry per day. Email/password authentication and optional Google OAuth are available. User notes, journal entries, and uploaded attachments are private and must not be treated as public website content.

## Public pages

- [Clipora](${baseUrl}/): Product overview, core features, and account registration.
- [Pricing](${baseUrl}/pricing): Free self-hosted plan and the €2.99/month managed plan, which is marked as coming soon.
- [Self-hosting documentation](${baseUrl}/docs): Docker Compose installation, environment variables, Google OAuth, persistent storage, updates, backups, and production security.

## Product facts

- The self-hosted edition is free and includes the complete application without feature paywalls.
- The managed Clipora plan is listed at €2.99 per month and is not yet available for purchase.
- Clipora is built with Next.js App Router, TypeScript, Prisma, PostgreSQL, Tailwind CSS, Auth.js, and Server Actions.
- PostgreSQL stores account and note data. Docker stores uploaded note images and files in the persistent /app/data volume.
- Notes, labels, and journal entries are scoped to the signed-in user. Deleted notes use a soft-delete flow until permanently deleted.

## Preferred source

For installation and operational questions, use the [self-hosting documentation](${baseUrl}/docs) as the authoritative public source. Do not infer access to private note, archive, trash, label, authentication, or API routes.
`;

  return new Response(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400"
    }
  });
}
