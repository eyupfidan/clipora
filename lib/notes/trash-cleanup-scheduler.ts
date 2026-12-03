import { purgeExpiredTrash } from "@/lib/notes/trash-cleanup";

const INITIAL_DELAY_MS = 60 * 1000;
const CLEANUP_INTERVAL_MS = 6 * 60 * 60 * 1000;

let started = false;

export function startTrashCleanupScheduler(): void {
  if (started) return;
  started = true;

  const runCleanup = async () => {
    try {
      const result = await purgeExpiredTrash();
      if (result.notesDeleted > 0) {
        console.info("[notes] purged expired trash:", result);
      }
    } catch (error) {
      console.error("[notes] trash cleanup failed:", error);
    }
  };

  setTimeout(runCleanup, INITIAL_DELAY_MS).unref?.();
  setInterval(runCleanup, CLEANUP_INTERVAL_MS).unref?.();
}
