import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { transferLegacyDataToUser } from "@/lib/auth/legacy-data";
import { isRegistrationAllowed } from "@/lib/auth/registration";
import { prisma } from "@/lib/database/prisma";
import { consumeRateLimit } from "@/lib/jobs/rate-limit";
import { apiError, createMobileSession, extractMobileSessionMetadata } from "@/lib/mobile/auth";
import { initializeDefaultLabels } from "@/lib/notes/default-labels";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const limit = consumeRateLimit(`mobile-register:${ip}`, 5, 60 * 60 * 1000);
  if (!limit.allowed) return apiError("TOO_MANY_ATTEMPTS", 429);

  if (!(await isRegistrationAllowed())) {
    return apiError("REGISTRATION_DISABLED", 403);
  }

  const body = await request.json().catch(() => null) as {
    name?: unknown;
    email?: unknown;
    password?: unknown;
    deviceName?: unknown;
  } | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!name || !email || !password) return apiError("MISSING_FIELDS");
  if (password.length < 8) return apiError("PASSWORD_TOO_SHORT");

  try {
    const user = await prisma.user.create({ data: { name, email, passwordHash: await bcrypt.hash(password, 12) } });
    await transferLegacyDataToUser(user.id);
    await initializeDefaultLabels(user.id);
    const session = await createMobileSession(
      user.id,
      extractMobileSessionMetadata(request, body?.deviceName)
    );
    return NextResponse.json({
      ...session,
      expiresAt: session.expiresAt.toISOString(),
      user: { id: user.id, name: user.name, email: user.email, image: user.image }
    }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return apiError("EMAIL_ALREADY_EXISTS", 409);
    }
    throw error;
  }
}
