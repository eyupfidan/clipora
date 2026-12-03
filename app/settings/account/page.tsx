import { redirect } from "next/navigation";
import { AccountSettingsView } from "@/components/account/AccountSettingsView";
import { isGoogleAuthConfigured } from "@/lib/auth/config";
import { getCurrentSession, requireUserId } from "@/lib/auth/current-user";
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
      webSessions: {
        where: { expiresAt: { gt: now } },
        orderBy: { lastUsedAt: "desc" },
        select: {
          id: true,
          userAgent: true,
          ipAddress: true,
          lastUsedAt: true,
          createdAt: true
        }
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
  const currentSessionId = (await getCurrentSession())?.sessionId;
  const webSessions = user.webSessions
    .map((session) => ({
      id: session.id,
      userAgent: session.userAgent,
      ipAddress: session.ipAddress,
      lastUsedAt: session.lastUsedAt.toISOString(),
      createdAt: session.createdAt.toISOString(),
      isCurrent: session.id === currentSessionId
    }))
    .sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent));

  return (
    <AccountSettingsView
      initialName={user.name ?? ""}
      email={user.email ?? ""}
      initialImage={user.image ?? null}
      hasPassword={Boolean(user.passwordHash)}
      initialGoogleConnected={user.accounts.length > 0}
      isGoogleConfigured={isGoogleAuthConfigured()}
      storageUsage={storageUsage}
      initialWebSessions={webSessions}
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
