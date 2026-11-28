import { prisma } from "@/lib/database/prisma";
import { fetchHiringCafeListings } from "@/lib/jobs/source-ozel";
import { getJobSettings } from "@/lib/jobs/settings";

export const JOB_SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000;

export async function getJobSyncIntervalMs(): Promise<number> {
  const settings = await getJobSettings();
  return settings.cronIntervalHours * 60 * 60 * 1000;
}

export type JobSyncResult = {
  ok: boolean;
  skipped: boolean;
  created: number;
  updated: number;
  removed: number;
  lastSyncedAt: Date | null;
  error?: string;
};

const SYNC_STATE_ID = "ozel";

let activeSync: Promise<JobSyncResult> | null = null;

async function getOrCreateState() {
  return prisma.jobSyncState.upsert({
    where: { id: SYNC_STATE_ID },
    create: { id: SYNC_STATE_ID },
    update: {}
  });
}

export async function getJobSyncState() {
  return prisma.jobSyncState.findUnique({ where: { id: SYNC_STATE_ID } });
}

export async function isJobDataStale(): Promise<boolean> {
  const [state, intervalMs] = await Promise.all([
    getOrCreateState(),
    getJobSyncIntervalMs()
  ]);
  if (!state.lastSyncedAt) return true;
  return Date.now() - state.lastSyncedAt.getTime() >= intervalMs;
}

export function syncJobListings(options: { force?: boolean } = {}): Promise<JobSyncResult> {
  if (!activeSync) {
    activeSync = runSync(options).finally(() => {
      activeSync = null;
    });
  }
  return activeSync;
}

async function runSync({ force }: { force?: boolean }): Promise<JobSyncResult> {
  const [state, intervalMs] = await Promise.all([
    getOrCreateState(),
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
    const listings = await fetchHiringCafeListings();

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
          create: { ...listing, lastSeenAt: startedAt },
          update: { ...listing, lastSeenAt: startedAt }
        })
      )
    );

    const removedResult = await prisma.jobListing.deleteMany({
      where: { lastSeenAt: { lt: startedAt } }
    });

    const lastSyncedAt = new Date();
    await prisma.jobSyncState.update({
      where: { id: SYNC_STATE_ID },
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
        where: { id: SYNC_STATE_ID },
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
