export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  const [{ startJobSyncScheduler }, { startTokenCleanupScheduler }, { startTrashCleanupScheduler }] = await Promise.all([
    import("./lib/jobs/scheduler"),
    import("./lib/auth/cleanup-scheduler"),
    import("./lib/notes/trash-cleanup-scheduler")
  ]);
  startJobSyncScheduler();
  startTokenCleanupScheduler();
  startTrashCleanupScheduler();
}
