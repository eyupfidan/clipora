import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const lastModified = new Date();

  return [
    {
      url: new URL("/", baseUrl).toString(),
      lastModified,
      changeFrequency: "weekly",
      priority: 1
    },
    {
      url: new URL("/pricing", baseUrl).toString(),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8
    },
    {
      url: new URL("/docs", baseUrl).toString(),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.9
    }
  ];
}
