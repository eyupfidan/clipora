import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";

const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 30;

export function hashMobileToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createMobileSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await prisma.$transaction([
    prisma.mobileSession.deleteMany({
      where: { OR: [{ userId, expiresAt: { lt: new Date() } }, { expiresAt: { lt: new Date() } }] }
    }),
    prisma.mobileSession.create({
      data: { userId, tokenHash: hashMobileToken(token), expiresAt }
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
    await prisma.mobileSession.update({ where: { id: session.id }, data: { lastUsedAt: new Date() } });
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
