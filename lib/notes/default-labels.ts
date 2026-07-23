import { prisma } from "@/lib/database/prisma";

export const DEFAULT_LABELS = [
  { name: "Health", icon: "heart-pulse" },
  { name: "Growth", icon: "ruler" },
  { name: "Education", icon: "graduation-cap" },
  { name: "Sports & Activities", icon: "trophy" },
  { name: "Travel", icon: "plane" },
  { name: "Artwork", icon: "palette" },
  { name: "Quotes", icon: "quote" },
  { name: "Documents", icon: "file-text" }
] as const;

export async function restoreMissingDefaultLabels(userId: string) {
  return prisma.$transaction(async (transaction) => {
    const existingLabels = await transaction.label.findMany({
      where: {
        userId,
        name: { in: DEFAULT_LABELS.map((label) => label.name) }
      },
      select: { name: true }
    });
    const existingNames = new Set(existingLabels.map((label) => label.name));
    const missingLabels = DEFAULT_LABELS.filter((label) => !existingNames.has(label.name));

    if (missingLabels.length === 0) {
      return 0;
    }

    const lastLabel = await transaction.label.findFirst({
      where: { userId },
      orderBy: { position: "desc" },
      select: { position: true }
    });
    const firstPosition = (lastLabel?.position ?? -1) + 1;
    const result = await transaction.label.createMany({
      data: missingLabels.map((label, index) => ({
        userId,
        name: label.name,
        icon: label.icon,
        position: firstPosition + index
      })),
      skipDuplicates: true
    });

    return result.count;
  });
}

export async function initializeDefaultLabels(userId: string) {
  await prisma.$transaction(async (transaction) => {
    const user = await transaction.user.findUnique({
      where: { id: userId },
      select: { defaultLabelsInitialized: true }
    });

    if (!user || user.defaultLabelsInitialized) {
      return;
    }

    const lastLabel = await transaction.label.findFirst({
      where: { userId },
      orderBy: { position: "desc" },
      select: { position: true }
    });
    let nextPosition = (lastLabel?.position ?? -1) + 1;

    for (const label of DEFAULT_LABELS) {
      await transaction.label.upsert({
        where: { userId_name: { userId, name: label.name } },
        update: { icon: label.icon },
        create: {
          userId,
          name: label.name,
          icon: label.icon,
          position: nextPosition++
        }
      });
    }

    await transaction.user.update({
      where: { id: userId },
      data: { defaultLabelsInitialized: true }
    });
  });
}
