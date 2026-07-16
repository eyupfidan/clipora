import type { Metadata } from "next";
import { SelfHostedDocsPage } from "@/components/public/SelfHostedDocsPage";
import { JsonLd } from "@/components/seo/JsonLd";
import { createPublicPageMetadata } from "@/lib/seo/site";
import { getDocsStructuredData } from "@/lib/seo/structured-data";

export const metadata: Metadata = createPublicPageMetadata({
  title: "Self-host Clipora – Docker installation guide",
  description: "Install Clipora with Docker Compose. Configure SQLite storage, Google OAuth, HTTPS, updates, backups, and production security.",
  path: "/docs",
  keywords: ["self-host Clipora", "Docker notes app", "Next.js self-hosting", "SQLite Docker", "private notes server"]
});

export default function DocsPage() {
  return <><JsonLd data={getDocsStructuredData()} /><SelfHostedDocsPage /></>;
}
