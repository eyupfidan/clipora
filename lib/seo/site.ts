import type { Metadata } from "next";

export const SITE_NAME = "Clipora";
export const DEFAULT_DESCRIPTION =
  "A calm, private notes and journal app with rich entries, flexible labels, search, archive, and free self-hosting.";

export function getSiteUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL;
  try {
    return new URL(configuredUrl || "http://localhost:3000");
  } catch {
    return new URL("http://localhost:3000");
  }
}

type PageMetadataInput = {
  title: string;
  description: string;
  path: string;
  keywords: string[];
};

export function createPublicPageMetadata({
  title,
  description,
  path,
  keywords
}: PageMetadataInput): Metadata {
  const canonical = new URL(path, getSiteUrl()).toString();

  return {
    title: { absolute: title },
    description,
    keywords,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      siteName: SITE_NAME,
      title,
      description,
      locale: "en_US",
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: "Clipora note-taking application"
        }
      ]
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/opengraph-image"]
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1
      }
    }
  };
}
