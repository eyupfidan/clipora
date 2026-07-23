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
