import { JOB_SYNC_INTERVAL_MS, syncJobListings } from "@/lib/jobs/sync";

const initialDelayMs = 20 * 1000;

let started = false;

export function startJobSyncScheduler(): void {
  if (started) return;
  started = true;

  const run = async () => {
    try {
      await syncJobListings();
    } catch (error) {
      console.error("[jobs] scheduled sync failed", error);
    }
  };

  setTimeout(run, initialDelayMs).unref?.();
  setInterval(run, JOB_SYNC_INTERVAL_MS).unref?.();
}
