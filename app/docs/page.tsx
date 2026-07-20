import type { Metadata } from "next";
import { SelfHostedDocsPage } from "@/components/public/SelfHostedDocsPage";
import { JsonLd } from "@/components/seo/JsonLd";
import { createPublicPageMetadata } from "@/lib/seo/site";
import { getDocsStructuredData } from "@/lib/seo/structured-data";

export const metadata: Metadata = createPublicPageMetadata({
  title: "Self-host Clipora – Docker installation guide",
  description: "Install Clipora with Docker Compose. Configure PostgreSQL, Google OAuth, image storage, backups, and production security.",
  path: "/docs",
  keywords: ["self-host Clipora", "Docker notes app", "Next.js self-hosting", "PostgreSQL Docker", "private notes server"]
});

export default function DocsPage() {
  return <><JsonLd data={getDocsStructuredData()} /><SelfHostedDocsPage /></>;
}
