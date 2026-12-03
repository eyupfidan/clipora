import {
  getHostname,
  getYouTubeThumbnail,
  type LinkPreview
} from "@/lib/notes/note-content";
import { fetchPublicText } from "@/lib/security/public-fetch";

const previewCache = new Map<string, { expiresAt: number; preview: LinkPreview | null }>();
const previewCacheTtlMs = 1000 * 60 * 60 * 24;

function readMetaTag(html: string, property: string) {
  const escapedProperty = property.replaceAll(":", "\\:");
  const propertyPattern = new RegExp(
    `<meta[^>]+(?:property|name)=["']${escapedProperty}["'][^>]+content=["']([^"']+)["'][^>]*>`,
    "i"
  );
  const contentFirstPattern = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escapedProperty}["'][^>]*>`,
    "i"
  );

  return html.match(propertyPattern)?.[1] ?? html.match(contentFirstPattern)?.[1] ?? "";
}

function readTitle(html: string) {
  return html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ?? "";
}

function decodeHtml(value: string) {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .trim();
}

function resolvePreviewImage(image: string, url: string) {
  if (!image) return undefined;

  try {
    return new URL(decodeHtml(image), url).toString();
  } catch {
    return undefined;
  }
}

async function buildLinkPreview(url: string): Promise<LinkPreview | null> {
  const cachedPreview = previewCache.get(url);
  if (cachedPreview && cachedPreview.expiresAt > Date.now()) {
    return cachedPreview.preview;
  }

  try {
    const hostname = getHostname(url);
    const response = await fetchPublicText(url, {
      accept: "text/html,application/xhtml+xml",
      "user-agent": "Clipora link preview bot"
    });

    if (!response.ok || !/html/i.test(response.contentType)) {
      previewCache.set(url, { expiresAt: Date.now() + previewCacheTtlMs, preview: null });
      return null;
    }

    const html = response.body;
    const title = decodeHtml(
      readMetaTag(html, "og:title") || readMetaTag(html, "twitter:title") || readTitle(html)
    );
    const siteName = decodeHtml(
      readMetaTag(html, "og:site_name") || readMetaTag(html, "twitter:site") || hostname
    );
    const image = resolvePreviewImage(
      readMetaTag(html, "og:image") ||
        readMetaTag(html, "twitter:image") ||
        readMetaTag(html, "twitter:image:src") ||
        getYouTubeThumbnail(url) ||
        "",
      url
    );

    if (!title && !image) {
      previewCache.set(url, { expiresAt: Date.now() + previewCacheTtlMs, preview: null });
      return null;
    }

    const preview = {
      url,
      title: title || hostname,
      siteName,
      image
    };
    previewCache.set(url, { expiresAt: Date.now() + previewCacheTtlMs, preview });

    return preview;
  } catch {
    previewCache.set(url, { expiresAt: Date.now() + previewCacheTtlMs, preview: null });
    return null;
  }
}

export async function getSafeLinkPreviews(urls: string[]) {
  const safeUrls = [...new Set(urls)]
    .map((url) => {
      try {
        const parsedUrl = new URL(url);
        return ["http:", "https:"].includes(parsedUrl.protocol) ? parsedUrl.toString() : null;
      } catch {
        return null;
      }
    })
    .filter((url): url is string => Boolean(url))
    .slice(0, 4);

  const previews = await Promise.all(safeUrls.map((url) => buildLinkPreview(url)));

  return previews.filter((preview): preview is LinkPreview => Boolean(preview));
}
