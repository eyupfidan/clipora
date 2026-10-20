import { prisma } from "@/lib/database/prisma";
import { fetchJobSourceListings } from "@/lib/jobs/source";
import { fetchHiringCafeListings } from "@/lib/jobs/source-ozel";
import { getJobSettings } from "@/lib/jobs/settings";

export const JOB_SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000;

export async function getJobSyncIntervalMs(): Promise<number> {
  const settings = await getJobSettings();
  return settings.cronIntervalHours * 60 * 60 * 1000;
}

export type JobSector = "devlet" | "ozel";

export type JobSyncResult = {
  ok: boolean;
  skipped: boolean;
  created: number;
  updated: number;
  removed: number;
  lastSyncedAt: Date | null;
  error?: string;
};

// Independent active sync promises per sector
let activeSyncDevlet: Promise<JobSyncResult> | null = null;
let activeSyncOzel: Promise<JobSyncResult> | null = null;

function getSyncStateId(sector: JobSector): string {
  return sector;
}

async function getOrCreateState(sector: JobSector) {
  const id = getSyncStateId(sector);
  return prisma.jobSyncState.upsert({
    where: { id },
    create: { id },
    update: {}
  });
}

export async function getJobSyncState(sector: JobSector) {
  return prisma.jobSyncState.findUnique({ where: { id: getSyncStateId(sector) } });
}

export async function isJobDataStale(sector: JobSector): Promise<boolean> {
  const [state, intervalMs] = await Promise.all([
    getOrCreateState(sector),
    getJobSyncIntervalMs()
  ]);
  if (!state.lastSyncedAt) return true;
  return Date.now() - state.lastSyncedAt.getTime() >= intervalMs;
}

export function syncJobListings(
  sector: JobSector,
  options: { force?: boolean } = {}
): Promise<JobSyncResult> {
  if (sector === "devlet") {
    if (!activeSyncDevlet) {
      activeSyncDevlet = runSync(sector, options).finally(() => {
        activeSyncDevlet = null;
      });
    }
    return activeSyncDevlet;
  } else {
    if (!activeSyncOzel) {
      activeSyncOzel = runSync(sector, options).finally(() => {
        activeSyncOzel = null;
      });
    }
    return activeSyncOzel;
  }
}

async function runSync(
  sector: JobSector,
  { force }: { force?: boolean }
): Promise<JobSyncResult> {
  const [state, intervalMs] = await Promise.all([
    getOrCreateState(sector),
    getJobSyncIntervalMs()
  ]);

  if (
    !force &&
    state.lastSyncedAt &&
    Date.now() - state.lastSyncedAt.getTime() < intervalMs
  ) {
    return {
      ok: true,
      skipped: true,
      created: 0,
      updated: 0,
      removed: 0,
      lastSyncedAt: state.lastSyncedAt
    };
  }

  const startedAt = new Date();

  try {
    const listings =
      sector === "devlet"
        ? await fetchJobSourceListings()
        : await fetchHiringCafeListings();

    if (listings.length === 0) {
      return {
        ok: true,
        skipped: true,
        created: 0,
        updated: 0,
        removed: 0,
        lastSyncedAt: state.lastSyncedAt
      };
    }

    const existing = await prisma.jobListing.findMany({
      where: { externalId: { in: listings.map((listing) => listing.externalId) } },
      select: { externalId: true }
    });
    const existingIds = new Set(existing.map((row) => row.externalId));
    const updated = listings.filter((listing) => existingIds.has(listing.externalId)).length;
    const created = listings.length - updated;

    await prisma.$transaction(
      listings.map((listing) =>
        prisma.jobListing.upsert({
          where: { externalId: listing.externalId },
          create: { ...listing, sector, lastSeenAt: startedAt },
          update: { ...listing, sector, lastSeenAt: startedAt }
        })
      )
    );

    // Only remove stale listings for THIS sector
    const removedResult = await prisma.jobListing.deleteMany({
      where: {
        sector,
        lastSeenAt: { lt: startedAt }
      }
    });

    const lastSyncedAt = new Date();
    await prisma.jobSyncState.update({
      where: { id: getSyncStateId(sector) },
      data: { lastSyncedAt, lastStatus: "ok", lastError: "" }
    });

    return {
      ok: true,
      skipped: false,
      created,
      updated,
      removed: removedResult.count,
      lastSyncedAt
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    await prisma.jobSyncState
      .update({
        where: { id: getSyncStateId(sector) },
        data: { lastStatus: "error", lastError: message.slice(0, 500) }
      })
      .catch(() => undefined);

    return {
      ok: false,
      skipped: false,
      created: 0,
      updated: 0,
      removed: 0,
      lastSyncedAt: state.lastSyncedAt,
      error: message
    };
  }
}
