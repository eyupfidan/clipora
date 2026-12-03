import { redirect } from "next/navigation";
import { AccountSettingsView } from "@/components/account/AccountSettingsView";
import { isGoogleAuthConfigured } from "@/lib/auth/config";
import { requireUserId } from "@/lib/auth/current-user";
import { prisma } from "@/lib/database/prisma";
import { getStorageUsage } from "@/lib/storage/usage";

export const dynamic = "force-dynamic";

export default async function AccountSettingsPage() {
  const userId = await requireUserId();

  const now = new Date();
  const storageUsagePromise = getStorageUsage(userId);
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      image: true,
      passwordHash: true,
      accounts: {
        where: { provider: "google" },
        select: { id: true }
      },
      mobileSessions: {
        where: { expiresAt: { gt: now } },
        orderBy: { lastUsedAt: "desc" },
        select: {
          id: true,
          deviceName: true,
          userAgent: true,
          lastUsedAt: true,
          createdAt: true,
          expiresAt: true
        }
      }
    }
  });

  if (!user) {
    redirect("/auth/login");
  }

  const storageUsage = await storageUsagePromise;

  return (
    <AccountSettingsView
      initialName={user.name ?? ""}
      email={user.email ?? ""}
      initialImage={user.image ?? null}
      hasPassword={Boolean(user.passwordHash)}
      initialGoogleConnected={user.accounts.length > 0}
      isGoogleConfigured={isGoogleAuthConfigured()}
      storageUsage={storageUsage}
      initialSessions={user.mobileSessions.map((session) => ({
        id: session.id,
        deviceName: session.deviceName,
        userAgent: session.userAgent,
        lastUsedAt: session.lastUsedAt.toISOString(),
        createdAt: session.createdAt.toISOString(),
        expiresAt: session.expiresAt.toISOString()
      }))}
    />
  );
}
