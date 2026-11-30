import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { consumeRateLimit } from "@/lib/jobs/rate-limit";
import { apiError, createMobileSession, extractMobileSessionMetadata } from "@/lib/mobile/auth";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const limit = consumeRateLimit(`mobile-login:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "TOO_MANY_ATTEMPTS", retryAfter: Math.ceil(limit.retryAfterMs / 1000) },
      { status: 429, headers: { "Retry-After": String(Math.ceil(limit.retryAfterMs / 1000)) } }
    );
  }

  const body = await request.json().catch(() => null) as {
    email?: unknown;
    password?: unknown;
    deviceName?: unknown;
  } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || !password) return apiError("INVALID_CREDENTIALS", 401);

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
