type HiringCafeListing = {
  externalId: string;
  title: string;
  institution: string;
  department: string;
  employmentType: string;
  listingType: number;
  status: string;
  keyword: string;
  startDate: Date | null;
  endDate: null;
  applyUrl: string;
  logoPath: string;
};

type RawHit = {
  objectID?: string;
  requisition_id?: string;
  job_information?: { title?: string };
  enriched_company_data?: { name?: string; homepage_uri?: string };
  v5_processed_job_data?: {
    core_job_title?: string;
    company_name?: string;
    company_website?: string;
    formatted_workplace_location?: string;
    workplace_type?: string;
    commitment?: string | string[];
    estimated_publish_date?: string;
  };
  attributed_org?: { website?: string; name?: string };
  apply_url?: string;
  is_expired?: boolean;
};

type NextData = {
  props?: {
    pageProps?: {
      ssrHits?: RawHit[];
    };
  };
};

import { getJobSettings } from "@/lib/jobs/settings";

const HIRINGCAFE_FALLBACK_URL =
  process.env.HIRINGCAFE_SEARCH_URL ??
  "https://hiringcafe.com/?searchState=%7B%22searchQuery%22%3A%22php%22%7D";

const SCRAPE_DO_API = "https://api.scrape.do/";

function normalizeHit(hit: RawHit): HiringCafeListing | null {
  const id = hit.objectID ?? hit.requisition_id;
  if (!id) return null;
  if (hit.is_expired) return null;

  const info = hit.job_information ?? {};
  const company = hit.enriched_company_data ?? {};
  const processed = hit.v5_processed_job_data ?? {};
  const org = hit.attributed_org ?? {};

  const title = (info.title ?? processed.core_job_title ?? "İlan").trim();
  const institution = (
    company.name ?? processed.company_name ?? org.name ?? "Özel Sektör"
  ).trim();

  const workplaceType = (processed.workplace_type ?? "").trim();
  const location = (processed.formatted_workplace_location ?? "").trim();
  const department = [workplaceType, location].filter(Boolean).join(" • ");

  const rawCommitment = processed.commitment ?? [];
  const employmentType = Array.isArray(rawCommitment)
    ? rawCommitment.join(", ")
    : String(rawCommitment);

  const rawWebsite = (
    company.homepage_uri ?? processed.company_website ?? org.website ?? ""
  ).trim();
  const domain = rawWebsite.replace(/^https?:\/\//, "").split("/")[0];
  const logoPath = domain
    ? `https://www.google.com/s2/favicons?domain=${domain}&sz=128`
    : "";

  const applyUrl = hit.apply_url ?? `https://hiringcafe.com/job/${id}`;
  const pubDate = processed.estimated_publish_date
    ? new Date(processed.estimated_publish_date)
    : null;

  return {
    externalId: `hiringcafe_${id}`,
    title,
    institution,
    department,
    employmentType,
    listingType: 2,
    status: "Aktif",
    keyword: "php",
    startDate: pubDate,
    endDate: null,
    applyUrl,
    logoPath,
  };
}

/**
 * Fetches PHP job listings from HiringCafe via the scrape.do API.
 * Returns an empty array on any failure so the sync never crashes.
 */
export async function fetchHiringCafeListings(): Promise<HiringCafeListing[]> {
  const token = process.env.SCRAPE_DO_TOKEN;
  if (!token) {
    console.error("[hiringcafe] SCRAPE_DO_TOKEN is not set");
    return [];
  }

  const settings = await getJobSettings();
  const targetUrl = settings.hiringCafeUrl || HIRINGCAFE_FALLBACK_URL;

  const apiUrl =
    `${SCRAPE_DO_API}?token=${encodeURIComponent(token)}&url=${encodeURIComponent(targetUrl)}&geoCode=tr&render=true`;

  let html: string;
  try {
    const res = await fetch(apiUrl, {
      method: "GET",
      headers: { Accept: "text/html" },
      signal: AbortSignal.timeout(60_000),
    });

    if (!res.ok) {
      console.error(`[hiringcafe] scrape.do returned ${res.status}`);
      return [];
    }

    html = await res.text();
  } catch (err) {
    console.error("[hiringcafe] fetch failed:", err);
    return [];
  }

  const marker = '<script id="__NEXT_DATA__" type="application/json">';
  const markerIdx = html.indexOf(marker);
  if (markerIdx === -1) {
    console.error("[hiringcafe] __NEXT_DATA__ not found in response");
    return [];
  }

  const jsonStart = markerIdx + marker.length;
  const jsonEnd = html.indexOf("</script>", jsonStart);
  if (jsonEnd === -1) {
    console.error("[hiringcafe] closing </script> not found");
    return [];
  }

  let data: NextData;
  try {
    data = JSON.parse(html.slice(jsonStart, jsonEnd)) as NextData;
  } catch {
    console.error("[hiringcafe] failed to parse __NEXT_DATA__ JSON");
    return [];
  }

  const ssrHits = data?.props?.pageProps?.ssrHits ?? [];
  const listings: HiringCafeListing[] = [];

  for (const hit of ssrHits) {
    const normalized = normalizeHit(hit);
    if (normalized) listings.push(normalized);
  }

  return listings;
}
