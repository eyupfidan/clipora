import { NextResponse } from "next/server";
import { getBearerToken, getMobileSession, hashMobileToken, unauthorized } from "@/lib/mobile/auth";
import { prisma } from "@/lib/database/prisma";

export async function GET(request: Request) {
  const session = await getMobileSession(request);
  if (!session) return unauthorized();
  return NextResponse.json({
    expiresAt: session.expiresAt.toISOString(),
    user: session.user
  });
}

export async function DELETE(request: Request) {
  const token = getBearerToken(request);
  if (token) {
    await prisma.mobileSession.deleteMany({ where: { tokenHash: hashMobileToken(token) } });
  }
  return new Response(null, { status: 204 });
}
