import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { consumeAuthAttempt, getClientIp } from "@/lib/auth/rate-limit";
import { prisma } from "@/lib/database/prisma";
import { apiError, createMobileSession, extractMobileSessionMetadata } from "@/lib/mobile/auth";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as {
    email?: unknown;
    password?: unknown;
    deviceName?: unknown;
  } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || !password) return apiError("INVALID_CREDENTIALS", 401);

  const limit = consumeAuthAttempt("login", getClientIp(request.headers), email);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "TOO_MANY_ATTEMPTS", retryAfter: Math.ceil(limit.retryAfterMs / 1000) },
      { status: 429, headers: { "Retry-After": String(Math.ceil(limit.retryAfterMs / 1000)) } }
    );
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user?.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
    return apiError("INVALID_CREDENTIALS", 401);
  }

  const session = await createMobileSession(
    user.id,
    extractMobileSessionMetadata(request, body?.deviceName)
  );
  return NextResponse.json({
    ...session,
    expiresAt: session.expiresAt.toISOString(),
    user: { id: user.id, name: user.name, email: user.email, image: user.image }
  });
}
