import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";

const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 30;

export type MobileSessionMetadata = {
  deviceName?: string;
  userAgent?: string;
};

function inferDeviceNameFromUserAgent(userAgent: string): string {
  if (!userAgent) return "";
  if (/iPhone/i.test(userAgent)) return "iPhone";
  if (/iPad/i.test(userAgent)) return "iPad";
  if (/Clipora|CFNetwork|Darwin/i.test(userAgent)) return "iOS App";
  if (/Android/i.test(userAgent)) return "Android";
  if (/Mac OS X|Macintosh/i.test(userAgent)) return "macOS";
  if (/Windows/i.test(userAgent)) return "Windows";
  if (/Linux/i.test(userAgent)) return "Linux";
  return "";
}

export function extractMobileSessionMetadata(
  request?: Request,
  explicitDeviceName?: unknown
): MobileSessionMetadata {
  const userAgent = (request?.headers.get("user-agent") ?? "").trim().slice(0, 255);
  const headerDevice = (request?.headers.get("x-device-name") ?? "").trim().slice(0, 100);
  const bodyDevice =
    typeof explicitDeviceName === "string" ? explicitDeviceName.trim().slice(0, 100) : "";

  const deviceName = bodyDevice || headerDevice || inferDeviceNameFromUserAgent(userAgent);
  return { deviceName, userAgent };
}

export function hashMobileToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createMobileSession(userId: string, metadata?: MobileSessionMetadata) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  const deviceName = (metadata?.deviceName ?? "").trim().slice(0, 100);
  const userAgent = (metadata?.userAgent ?? "").trim().slice(0, 255);

  await prisma.$transaction([
    prisma.mobileSession.deleteMany({
      where: { expiresAt: { lt: new Date() } }
    }),
    prisma.mobileSession.create({
      data: {
        userId,
        tokenHash: hashMobileToken(token),
        deviceName,
        userAgent,
        expiresAt
      }
    })
  ]);

  return { token, expiresAt };
}

export function getBearerToken(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const [scheme, token] = authorization.split(" ");
  return scheme.toLowerCase() === "bearer" && token ? token : null;
}

export async function getMobileSession(request: Request) {
  const token = getBearerToken(request);
  if (!token) return null;

  const session = await prisma.mobileSession.findUnique({
    where: { tokenHash: hashMobileToken(token) },
    include: { user: { select: { id: true, name: true, email: true, image: true } } }
  });

  if (!session) return null;
  if (session.expiresAt <= new Date()) {
    await prisma.mobileSession.delete({ where: { id: session.id } }).catch(() => undefined);
    return null;
  }

  if (Date.now() - session.lastUsedAt.getTime() > 1000 * 60 * 15) {
    const meta = extractMobileSessionMetadata(request);
    await prisma.mobileSession.update({
      where: { id: session.id },
      data: {
        lastUsedAt: new Date(),
        ...(!session.userAgent && meta.userAgent ? { userAgent: meta.userAgent } : {}),
        ...(!session.deviceName && meta.deviceName ? { deviceName: meta.deviceName } : {})
      }
    });
  }
  return session;
}

export async function requireMobileUser(request: Request) {
  const session = await getMobileSession(request);
  return session?.user ?? null;
}

export function unauthorized() {
  return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
}

export function apiError(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}
