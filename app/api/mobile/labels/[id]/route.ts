import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { apiError, requireMobileUser, unauthorized } from "@/lib/mobile/auth";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const user = await requireMobileUser(request); if (!user) return unauthorized();
  const { id } = await params;
  const body = await request.json().catch(() => null) as { name?: unknown; icon?: unknown } | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) return apiError("EMPTY_LABEL");
  if (!await prisma.label.findFirst({ where: { id, userId: user.id }, select: { id: true } })) return apiError("NOT_FOUND", 404);
  try {
    const label = await prisma.label.update({ where: { id }, data: { name, icon: typeof body?.icon === "string" ? body.icon : undefined } });
    return NextResponse.json({ label: { ...label, createdAt: label.createdAt.toISOString() } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return apiError("DUPLICATE_LABEL", 409);
    throw error;
  }
}

export async function DELETE(request: Request, { params }: Context) {
  const user = await requireMobileUser(request); if (!user) return unauthorized();
  const { id } = await params;
  const deleted = await prisma.$transaction(async (transaction) => {
    const result = await transaction.label.deleteMany({ where: { id, userId: user.id } });
    if (result.count) await transaction.note.updateMany({ where: { userId: user.id, labels: { none: {} } }, data: { showOnHomepage: true } });
    return result.count;
  });
  if (!deleted) return apiError("NOT_FOUND", 404);
  return new Response(null, { status: 204 });
}
