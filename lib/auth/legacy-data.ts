import { prisma } from "@/lib/database/prisma";

const legacyUserId = "local-user";

export async function transferLegacyDataToUser(userId: string) {
  if (userId === legacyUserId) {
    return;
  }

  const legacyUser = await prisma.user.findUnique({
    where: { id: legacyUserId },
    select: { id: true }
  });

  if (!legacyUser) {
    return;
  }

  await prisma.$transaction([
    prisma.label.updateMany({
      where: { userId: legacyUserId },
      data: { userId }
    }),
    prisma.note.updateMany({
      where: { userId: legacyUserId },
      data: { userId }
    }),
    prisma.journalEntry.updateMany({
      where: { userId: legacyUserId },
      data: { userId }
    }),
    prisma.user.delete({
      where: { id: legacyUserId }
    })
  ]);
}
