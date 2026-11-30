import { prisma } from "@/lib/database/prisma";

const DISABLED_VALUES = new Set(["false", "0", "no", "off"]);

/**
 * Returns true when `ALLOW_REGISTRATION` explicitly disables public signups.
 */
export function isRegistrationEnvDisabled(): boolean {
  const raw = process.env.ALLOW_REGISTRATION?.trim().toLowerCase();
  return raw ? DISABLED_VALUES.has(raw) : false;
}

/**
 * Allows registration when open, or for the very first real user when
 * `ALLOW_REGISTRATION=false` (so a self-hosted owner can create the initial account).
 */
export async function isRegistrationAllowed(): Promise<boolean> {
  if (!isRegistrationEnvDisabled()) {
    return true;
  }

  const userCount = await prisma.user.count({
    where: { id: { not: "local-user" } }
  });

  return userCount === 0;
}
