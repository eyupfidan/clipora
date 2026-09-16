import { prisma } from "@/lib/database/prisma";
import { fetchJobSourceListings } from "@/lib/jobs/source";

export const JOB_SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000;

export type JobSyncResult = {
  ok: boolean;
  skipped: boolean;
  created: number;
  updated: number;
  removed: number;
  lastSyncedAt: Date | null;
  error?: string;
};

let activeSync: Promise<JobSyncResult> | null = null;

async function getOrCreateState() {
  return prisma.jobSyncState.upsert({
    where: { id: "singleton" },
    create: { id: "singleton" },
    update: {}
  });
}

export async function getJobSyncState() {
  return prisma.jobSyncState.findUnique({ where: { id: "singleton" } });
}

export async function isJobDataStale(): Promise<boolean> {
  const state = await getOrCreateState();
  if (!state.lastSyncedAt) return true;
  return Date.now() - state.lastSyncedAt.getTime() >= JOB_SYNC_INTERVAL_MS;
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
  const state = await getOrCreateState();

  if (!force && state.lastSyncedAt && Date.now() - state.lastSyncedAt.getTime() < JOB_SYNC_INTERVAL_MS) {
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
    const listings = await fetchJobSourceListings();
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

    let created = 0;
    let updated = 0;

    for (const listing of listings) {
      const existing = await prisma.jobListing.findUnique({
        where: { externalId: listing.externalId },
        select: { id: true }
      });

      await prisma.jobListing.upsert({
        where: { externalId: listing.externalId },
        create: { ...listing, lastSeenAt: startedAt },
        update: { ...listing, lastSeenAt: startedAt }
      });

      if (existing) updated += 1;
      else created += 1;
    }

    const removedResult = await prisma.jobListing.deleteMany({
      where: {
        lastSeenAt: { lt: startedAt }
      }
    });

    const lastSyncedAt = new Date();
    await prisma.jobSyncState.update({
      where: { id: "singleton" },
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
        where: { id: "singleton" },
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
