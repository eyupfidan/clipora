import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo/site";

const publicPageLastModified = `${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`;

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();

  return [
    {
      url: new URL("/", baseUrl).toString(),
      lastModified: publicPageLastModified,
      changeFrequency: "weekly",
      priority: 1
    },
    {
      url: new URL("/pricing", baseUrl).toString(),
      lastModified: publicPageLastModified,
      changeFrequency: "monthly",
      priority: 0.8
    },
    {
      url: new URL("/docs", baseUrl).toString(),
      lastModified: publicPageLastModified,
      changeFrequency: "monthly",
      priority: 0.9
    }
  ];
}
