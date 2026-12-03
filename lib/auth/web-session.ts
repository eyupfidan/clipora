import "server-only";

import { headers } from "next/headers";
import { getClientIp } from "@/lib/auth/rate-limit";
import { prisma } from "@/lib/database/prisma";

export const WEB_SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
export const WEB_SESSION_REVOKED = "WebSessionRevoked";

const maxAgeMs = WEB_SESSION_MAX_AGE_SECONDS * 1000;
const touchIntervalMs = 5 * 60 * 1000;

async function readRequestMetadata() {
  try {
    const requestHeaders = await headers();
    const ip = getClientIp(requestHeaders);
    return {
      userAgent: (requestHeaders.get("user-agent") ?? "").slice(0, 512),
      ipAddress: ip === "unknown" ? "" : ip.slice(0, 64)
    };
  } catch {
    return { userAgent: "", ipAddress: "" };
  }
}

export async function createWebSession(userId: string) {
  const metadata = await readRequestMetadata();
  const session = await prisma.webSession.create({
    data: { userId, ...metadata, expiresAt: new Date(Date.now() + maxAgeMs) },
    select: { id: true }
  });
  return session.id;
}

export async function isWebSessionActive(sessionId: string, userId: string) {
  const session = await prisma.webSession.findUnique({
    where: { id: sessionId },
    select: { userId: true, lastUsedAt: true, expiresAt: true }
  });

  const now = Date.now();
  if (!session || session.userId !== userId || session.expiresAt.getTime() <= now) {
    return false;
  }

  if (now - session.lastUsedAt.getTime() > touchIntervalMs) {
    await prisma.webSession
      .update({
        where: { id: sessionId },
        data: { lastUsedAt: new Date(now), expiresAt: new Date(now + maxAgeMs) }
      })
      .catch(() => undefined);
  }

  return true;
}

export async function deleteWebSession(sessionId: string) {
  await prisma.webSession.deleteMany({ where: { id: sessionId } });
}
