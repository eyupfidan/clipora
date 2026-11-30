import { redirect } from "next/navigation";
import { AccountSettingsView } from "@/components/account/AccountSettingsView";
import { isGoogleAuthConfigured } from "@/lib/auth/config";
import { requireUserId } from "@/lib/auth/current-user";
import { prisma } from "@/lib/database/prisma";

export const dynamic = "force-dynamic";

export default async function AccountSettingsPage() {
  const userId = await requireUserId();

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
      }
    }
  });

  if (!user) {
    redirect("/auth/login");
  }

  return (
    <AccountSettingsView
      initialName={user.name ?? ""}
      email={user.email ?? ""}
      initialImage={user.image ?? null}
      hasPassword={Boolean(user.passwordHash)}
      initialGoogleConnected={user.accounts.length > 0}
      isGoogleConfigured={isGoogleAuthConfigured()}
    />
  );
}
