import { JOB_SYNC_INTERVAL_MS, syncJobListings } from "@/lib/jobs/sync";

const initialDelayMs = 20 * 1000;

let started = false;

export function startJobSyncScheduler(): void {
  if (started) return;
  started = true;

  const runDevlet = async () => {
    try {
      await syncJobListings("devlet");
    } catch (error) {
      console.error("[jobs] devlet sync failed", error);
    }
  };

  const runOzel = async () => {
    try {
      await syncJobListings("ozel");
    } catch (error) {
      console.error("[jobs] ozel sync failed", error);
    }
  };

  // Both sectors start independently with a small stagger
  setTimeout(runDevlet, initialDelayMs).unref?.();
  setTimeout(runOzel, initialDelayMs + 5000).unref?.();

  setInterval(runDevlet, JOB_SYNC_INTERVAL_MS).unref?.();
  setInterval(runOzel, JOB_SYNC_INTERVAL_MS).unref?.();
}
