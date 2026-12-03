import "server-only";

import { prisma } from "@/lib/database/prisma";

export type TokenCleanupResult = {
  mobileSessionsDeleted: number;
  passwordResetTokensDeleted: number;
  verificationTokensDeleted: number;
  webSessionsDeleted: number;
};

/**
 * Removes expired MobileSession, WebSession, PasswordResetToken, and VerificationToken records.
 */
export async function cleanupExpiredTokens(now = new Date()): Promise<TokenCleanupResult> {
  const [mobileRes, resetRes, verificationRes, webRes] = await Promise.all([
    prisma.mobileSession.deleteMany({
      where: { expiresAt: { lt: now } }
    }),
    prisma.passwordResetToken.deleteMany({
      where: { expiresAt: { lt: now } }
    }),
    prisma.verificationToken.deleteMany({
      where: { expires: { lt: now } }
    }),
    prisma.webSession.deleteMany({
      where: { expiresAt: { lt: now } }
    })
  ]);

  return {
    mobileSessionsDeleted: mobileRes.count,
    passwordResetTokensDeleted: resetRes.count,
    verificationTokensDeleted: verificationRes.count,
    webSessionsDeleted: webRes.count
  };
}
