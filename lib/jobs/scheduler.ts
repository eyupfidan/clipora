import { syncJobListings } from "@/lib/jobs/sync";

const initialDelayMs = 20 * 1000;
const SCHEDULER_CHECK_INTERVAL_MS = 60 * 1000; // Check every 60s for stale data

let started = false;

export function startJobSyncScheduler(): void {
  if (started) return;
  started = true;

  const checkAndRun = async () => {
    try {
      await syncJobListings("devlet");
    } catch (error) {
      console.error("[jobs] devlet sync failed", error);
    }

    try {
      await syncJobListings("ozel");
    } catch (error) {
      console.error("[jobs] ozel sync failed", error);
    }
  };

  // Initial delay
  setTimeout(checkAndRun, initialDelayMs).unref?.();

  // Periodic check: syncJobListings will skip if not yet stale based on current settings
  setInterval(checkAndRun, SCHEDULER_CHECK_INTERVAL_MS).unref?.();
}
