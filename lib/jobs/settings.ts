import { prisma } from "@/lib/database/prisma";

export type JobSettingsData = {
  cronIntervalHours: number;
  rateLimitForceWindowSec: number;
  rateLimitForceMaxReq: number;
  rateLimitAutoWindowSec: number;
  rateLimitAutoMaxReq: number;
  hiringCafeUrl: string;
};

export const DEFAULT_JOB_SETTINGS: JobSettingsData = {
  cronIntervalHours: 6,
  rateLimitForceWindowSec: 60,
  rateLimitForceMaxReq: 3,
  rateLimitAutoWindowSec: 60,
  rateLimitAutoMaxReq: 20,
  hiringCafeUrl:
    process.env.HIRINGCAFE_SEARCH_URL ??
    "https://hiringcafe.com/?searchState=%7B%22searchQuery%22%3A%22php%22%7D"
};

let cachedSettings: JobSettingsData | null = null;
let cacheExpiry = 0;
const CACHE_TTL_MS = 15_000;

export async function getJobSettings(): Promise<JobSettingsData> {
  const now = Date.now();
  if (cachedSettings && cacheExpiry > now) {
    return cachedSettings;
  }

  try {
    const record = await prisma.jobSettings.upsert({
      where: { id: "singleton" },
      create: {
        id: "singleton",
        ...DEFAULT_JOB_SETTINGS
      },
      update: {}
    });

    cachedSettings = {
      cronIntervalHours: Math.max(1, record.cronIntervalHours),
      rateLimitForceWindowSec: Math.max(1, record.rateLimitForceWindowSec),
      rateLimitForceMaxReq: Math.max(1, record.rateLimitForceMaxReq),
      rateLimitAutoWindowSec: Math.max(1, record.rateLimitAutoWindowSec),
      rateLimitAutoMaxReq: Math.max(1, record.rateLimitAutoMaxReq),
      hiringCafeUrl:
        record.hiringCafeUrl?.trim() || DEFAULT_JOB_SETTINGS.hiringCafeUrl
    };
    cacheExpiry = now + CACHE_TTL_MS;
    return cachedSettings;
  } catch (error) {
    console.error("[job-settings] Failed to load settings from DB:", error);
    return DEFAULT_JOB_SETTINGS;
  }
}

export async function updateJobSettings(
  input: Partial<JobSettingsData>
): Promise<JobSettingsData> {
  const sanitized: Partial<JobSettingsData> = {};

  if (typeof input.cronIntervalHours === "number") {
    sanitized.cronIntervalHours = Math.min(168, Math.max(1, Math.round(input.cronIntervalHours)));
  }
  if (typeof input.rateLimitForceWindowSec === "number") {
    sanitized.rateLimitForceWindowSec = Math.min(3600, Math.max(5, Math.round(input.rateLimitForceWindowSec)));
  }
  if (typeof input.rateLimitForceMaxReq === "number") {
    sanitized.rateLimitForceMaxReq = Math.min(100, Math.max(1, Math.round(input.rateLimitForceMaxReq)));
  }
  if (typeof input.rateLimitAutoWindowSec === "number") {
    sanitized.rateLimitAutoWindowSec = Math.min(3600, Math.max(5, Math.round(input.rateLimitAutoWindowSec)));
  }
  if (typeof input.rateLimitAutoMaxReq === "number") {
    sanitized.rateLimitAutoMaxReq = Math.min(500, Math.max(1, Math.round(input.rateLimitAutoMaxReq)));
  }
  if (typeof input.hiringCafeUrl === "string") {
    const trimmedUrl = input.hiringCafeUrl.trim();
    if (trimmedUrl.startsWith("http://") || trimmedUrl.startsWith("https://")) {
      sanitized.hiringCafeUrl = trimmedUrl;
    }
  }

  const record = await prisma.jobSettings.upsert({
    where: { id: "singleton" },
    create: {
      id: "singleton",
      ...DEFAULT_JOB_SETTINGS,
      ...sanitized
    },
    update: sanitized
  });

  cachedSettings = {
    cronIntervalHours: record.cronIntervalHours,
    rateLimitForceWindowSec: record.rateLimitForceWindowSec,
    rateLimitForceMaxReq: record.rateLimitForceMaxReq,
    rateLimitAutoWindowSec: record.rateLimitAutoWindowSec,
    rateLimitAutoMaxReq: record.rateLimitAutoMaxReq,
    hiringCafeUrl:
      record.hiringCafeUrl?.trim() || DEFAULT_JOB_SETTINGS.hiringCafeUrl
  };
  cacheExpiry = Date.now() + CACHE_TTL_MS;

  return cachedSettings;
}
