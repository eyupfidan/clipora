"use client";

import { ExternalLink } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { extractUrls, type LinkPreview } from "@/lib/notes/note-content";

type LinkPreviewListProps = {
  content: string;
  compact?: boolean;
};

const previewCache = new Map<string, LinkPreview | null>();
const previewRequests = new Map<string, Promise<LinkPreview[]>>();
const previewStoragePrefix = "clipora-link-preview:";
const previewStorageTtlMs = 1000 * 60 * 60 * 24;

type StoredPreview = {
  expiresAt: number;
  preview: LinkPreview | null;
};

function getPreviewStorageKey(url: string) {
  return `${previewStoragePrefix}${url}`;
}

function readStoredPreview(url: string) {
  try {
    const storedValue = window.sessionStorage.getItem(getPreviewStorageKey(url));
    if (!storedValue) return undefined;

    const storedPreview = JSON.parse(storedValue) as StoredPreview;
    if (storedPreview.expiresAt <= Date.now()) {
      window.sessionStorage.removeItem(getPreviewStorageKey(url));
      return undefined;
    }

    previewCache.set(url, storedPreview.preview);
    return storedPreview.preview;
  } catch {
    return undefined;
  }
}

function writeStoredPreview(url: string, preview: LinkPreview | null) {
  previewCache.set(url, preview);

  try {
    window.sessionStorage.setItem(
      getPreviewStorageKey(url),
      JSON.stringify({
        expiresAt: Date.now() + previewStorageTtlMs,
        preview
      } satisfies StoredPreview)
    );
  } catch {
    // Session storage can be unavailable in private or restricted contexts.
  }
}

async function fetchLinkPreviews(urls: string[]) {
  const params = new URLSearchParams();
  for (const url of urls) {
    params.append("url", url);
  }

  const response = await fetch(`/api/link-previews?${params.toString()}`, {
    method: "GET",
    cache: "force-cache"
  });

  if (!response.ok) return [];

  return (await response.json()) as LinkPreview[];
}

function getCachedPreviews(urls: string[]) {
  return urls
    .map((url) => previewCache.get(url))
    .filter((preview): preview is LinkPreview => Boolean(preview));
}

export function LinkPreviewList({ content, compact }: LinkPreviewListProps) {
  const urlKey = useMemo(
    () => extractUrls(content).slice(0, compact ? 2 : 4).join("\n"),
    [content, compact]
  );
  const urls = useMemo(() => (urlKey ? urlKey.split("\n") : []), [urlKey]);
  const anchorRef = useRef<HTMLDivElement>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);
  const [previews, setPreviews] = useState<LinkPreview[]>(() => getCachedPreviews(urls));

  useEffect(() => {
    const anchor = anchorRef.current?.closest("article") ?? anchorRef.current;
    if (!compact || !urlKey || !anchor || isNearViewport) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        setIsNearViewport(true);
        observer.disconnect();
      }
    }, { rootMargin: "200px" });
    observer.observe(anchor);

    return () => observer.disconnect();
  }, [compact, isNearViewport, urlKey]);

  useEffect(() => {
    if (!urlKey || (compact && !isNearViewport)) return;

    const requestUrls = urlKey.split("\n");
    const missingUrls = requestUrls.filter((url) => {
      if (previewCache.has(url)) return false;
      return readStoredPreview(url) === undefined;
    });

    if (missingUrls.length === 0) {
      window.setTimeout(() => setPreviews(getCachedPreviews(requestUrls)), 0);
      return;
    }

    let isCurrent = true;
    window.setTimeout(() => {
      if (isCurrent) setPreviews(getCachedPreviews(requestUrls));
    }, 0);

    const requestKey = missingUrls.join("\n");
    const request =
      previewRequests.get(requestKey) ??
      fetchLinkPreviews(missingUrls).finally(() => {
        previewRequests.delete(requestKey);
      });
    previewRequests.set(requestKey, request);

    void request.then((nextPreviews) => {
      const nextPreviewByUrl = new Map(nextPreviews.map((preview) => [preview.url, preview]));
      for (const url of missingUrls) {
        writeStoredPreview(url, nextPreviewByUrl.get(url) ?? null);
      }
      if (isCurrent) setPreviews(getCachedPreviews(requestUrls));
    }).catch(() => {
      // Leave the preview uncached so it can be retried when the card remounts.
    });

    return () => {
      isCurrent = false;
    };
  }, [compact, isNearViewport, urlKey]);

  if (urls.length === 0) return null;

  const currentPreviews = previews.filter((preview) => urls.includes(preview.url));
  const visiblePreviews = urls
    .map((url) => currentPreviews.find((preview) => preview.url === url))
    .filter((preview): preview is LinkPreview => Boolean(preview));

  if (visiblePreviews.length === 0) {
    return compact && !isNearViewport ? <div ref={anchorRef} aria-hidden="true" /> : null;
  }

  return (
    <div ref={anchorRef} className={compact ? "border-t border-[#e0e0e0]" : "mt-5 space-y-3"}>
      {visiblePreviews.map((preview) => (
        <a
          key={preview.url}
          href={preview.url}
          target="_blank"
          rel="noreferrer"
          className={[
            "flex overflow-hidden transition hover:bg-black/5",
            compact
              ? "min-h-14 border-b border-[#e0e0e0] bg-white/70 last:border-b-0"
              : "min-h-16 rounded-lg border border-[#dadce0] bg-white/70 shadow-sm hover:shadow-keep"
          ].join(" ")}
          onClick={(event) => event.stopPropagation()}
          onMouseDown={(event) => event.stopPropagation()}
        >
          {preview.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview.image} alt="" className={compact ? "h-14 w-14 shrink-0 object-cover" : "h-16 w-20 shrink-0 object-cover"} />
          ) : (
            <span className={compact ? "grid h-14 w-14 shrink-0 place-items-center bg-black/5 text-[#5f6368]" : "grid h-16 w-20 shrink-0 place-items-center bg-black/5 text-[#5f6368]"}>
              <ExternalLink size={compact ? 18 : 20} />
            </span>
          )}
          <span className="flex min-w-0 flex-1 flex-col justify-center px-3 py-1">
            <span className={compact ? "line-clamp-1 text-sm font-medium text-[#202124]" : "truncate text-sm font-medium text-[#202124]"}>
              {preview.title}
            </span>
            <span className="mt-0.5 truncate text-xs text-[#5f6368]">{preview.siteName}</span>
          </span>
          {compact ? (
            <span className="grid w-8 shrink-0 place-items-start pt-3 text-[#5f6368]">
              <ExternalLink size={16} />
            </span>
          ) : null}
        </a>
      ))}
    </div>
  );
}
