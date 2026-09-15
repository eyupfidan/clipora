import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { apiError, requireMobileUser, unauthorized } from "@/lib/mobile/auth";
import { stringArray } from "@/lib/mobile/request";
import { initializeDefaultLabels } from "@/lib/notes/default-labels";

export async function GET(request: Request) {
  const user = await requireMobileUser(request); if (!user) return unauthorized();
  await initializeDefaultLabels(user.id);
  const labels = await prisma.label.findMany({
    where: { userId: user.id },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    include: { _count: { select: { notes: { where: { note: { isDeleted: false } } } } } }
  });
  return NextResponse.json({ labels: labels.map(({ _count, ...label }) => ({ ...label, createdAt: label.createdAt.toISOString(), noteCount: _count.notes })) });
}

export async function POST(request: Request) {
  const user = await requireMobileUser(request); if (!user) return unauthorized();
  const body = await request.json().catch(() => null) as { name?: unknown; icon?: unknown } | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) return apiError("EMPTY_LABEL");
  try {
    const last = await prisma.label.findFirst({ where: { userId: user.id }, orderBy: { position: "desc" }, select: { position: true } });
    const label = await prisma.label.create({ data: { userId: user.id, name, icon: typeof body?.icon === "string" ? body.icon : null, position: (last?.position ?? -1) + 1 } });
    return NextResponse.json({ label: { ...label, createdAt: label.createdAt.toISOString(), noteCount: 0 } }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return apiError("DUPLICATE_LABEL", 409);
    throw error;
  }
}

export async function PUT(request: Request) {
  const user = await requireMobileUser(request); if (!user) return unauthorized();
  const body = await request.json().catch(() => null) as { labelIds?: unknown } | null;
  const labelIds = stringArray(body?.labelIds);
  if (labelIds.length !== await prisma.label.count({ where: { userId: user.id } }) || labelIds.length !== await prisma.label.count({ where: { userId: user.id, id: { in: labelIds } } })) return apiError("INVALID_LABEL_ORDER");
  await prisma.$transaction(labelIds.map((id, position) => prisma.label.updateMany({ where: { id, userId: user.id }, data: { position } })));
  return NextResponse.json({ ok: true });
}
