import { cleanupExpiredTokens } from "@/lib/auth/token-cleanup";

const INITIAL_DELAY_MS = 30 * 1000;
const CLEANUP_INTERVAL_MS = 6 * 60 * 60 * 1000;

let started = false;

export function startTokenCleanupScheduler(): void {
  if (started) return;
  started = true;

  const runCleanup = async () => {
    try {
      const result = await cleanupExpiredTokens();
      const total =
        result.mobileSessionsDeleted +
        result.passwordResetTokensDeleted +
        result.verificationTokensDeleted +
        result.webSessionsDeleted;

      if (total > 0) {
        console.info("[auth] cleaned up expired tokens:", result);
      }
    } catch (error) {
      console.error("[auth] expired token cleanup failed:", error);
    }
  };

  setTimeout(runCleanup, INITIAL_DELAY_MS).unref?.();
  setInterval(runCleanup, CLEANUP_INTERVAL_MS).unref?.();
}
