import { execFile } from "node:child_process";
import path from "node:path";

export type HiringCafeListing = {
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

type ScraperOutput = {
  ok: boolean;
  error?: string;
  count?: number;
  items: HiringCafeListing[];
};

const HIRINGCAFE_SEARCH_URL = process.env.HIRINGCAFE_SEARCH_URL
  ?? "https://hiringcafe.com/?searchState=%7B%22searchQuery%22%3A%22php%22%7D";

const SCRIPT_PATH = path.join(process.cwd(), "lib", "jobs", "fetch_hiringcafe.py");


/**
 * Fetches listings from HiringCafe via the Python nodriver script.
 * Returns an empty array on any failure so the sync never crashes.
 */
export async function fetchHiringCafeListings(): Promise<HiringCafeListing[]> {
  return new Promise((resolve) => {
    execFile(
      "python",
      [SCRIPT_PATH, HIRINGCAFE_SEARCH_URL],
      { timeout: 60_000 },
      (error, stdout, stderr) => {
        if (error) {
          console.error("[hiringcafe] python script error:", error.message, stderr);
          resolve([]);
          return;
        }

        let parsed: ScraperOutput;
        try {
          parsed = JSON.parse(stdout.trim()) as ScraperOutput;
        } catch {
          console.error("[hiringcafe] invalid JSON from script:", stdout.slice(0, 200));
          resolve([]);
          return;
        }

        if (!parsed.ok || !Array.isArray(parsed.items)) {
          console.error("[hiringcafe] script returned error:", parsed.error);
          resolve([]);
          return;
        }

        resolve(parsed.items);
      }
    );
  });
}
