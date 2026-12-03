import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo/site";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/pricing", "/docs", "/llms.txt"],
      disallow: ["/api/", "/auth/", "/archive", "/trash", "/labels/", "/journal", "/s/"]
    },
    sitemap: new URL("/sitemap.xml", baseUrl).toString(),
    host: baseUrl.origin
  };
}
