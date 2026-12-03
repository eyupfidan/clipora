"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import {
  deleteManagedAvatarIfOwned,
  storeAvatarFile,
  validateAvatarFile
} from "@/lib/auth/avatar";
import { getCurrentSession, requireUserId } from "@/lib/auth/current-user";
import { prisma } from "@/lib/database/prisma";
import { deleteStoredAttachments } from "@/lib/notes/attachments";
import { deleteStoredImages } from "@/lib/notes/images";

export type AccountProfileActionResult =
  | { ok: true; name: string; image: string | null }
  | { ok: false; error: string };

export type AccountSecurityActionResult =
  | { ok: true }
  | { ok: false; error: string };

function revalidateAccountPaths() {
  revalidatePath("/");
  revalidatePath("/settings/account");
}

export async function updateProfileAction(
  formData: FormData
): Promise<AccountProfileActionResult> {
  const userId = await requireUserId();
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const removeAvatar = String(formData.get("removeAvatar") ?? "") === "true";
  const avatarEntry = formData.get("avatar");
  const avatarFile =
    avatarEntry instanceof File && avatarEntry.size > 0 ? avatarEntry : null;

  if (!name) {
    return { ok: false, error: "NAME_REQUIRED" };
  }

  const currentUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { image: true }
  });
  if (!currentUser) {
    return { ok: false, error: "USER_NOT_FOUND" };
  }

  let nextImage: string | null | undefined = undefined;
  let uploadedImageUrl: string | null = null;

  if (avatarFile) {
    const fileError = validateAvatarFile(avatarFile);
    if (fileError) {
      return { ok: false, error: fileError };
    }
    try {
      uploadedImageUrl = await storeAvatarFile(avatarFile);
      nextImage = uploadedImageUrl;
    } catch {
      return { ok: false, error: "AVATAR_UPLOAD_FAILED" };
    }
  } else if (removeAvatar) {
    nextImage = null;
  }

  try {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        name,
        ...(nextImage !== undefined ? { image: nextImage } : {})
      },
      select: { name: true, image: true }
    });

    if (nextImage !== undefined && currentUser.image && currentUser.image !== updated.image) {
      await deleteManagedAvatarIfOwned(currentUser.image);
    }

    revalidateAccountPaths();
    return {
      ok: true,
      name: updated.name ?? name,
      image: updated.image
    };
  } catch {
    if (uploadedImageUrl) {
      await deleteManagedAvatarIfOwned(uploadedImageUrl);
    }
    return { ok: false, error: "PROFILE_UPDATE_FAILED" };
  }
}

export async function changePasswordAction(input: {
  currentPassword?: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<AccountSecurityActionResult> {
  const userId = await requireUserId();
  const currentPassword = input.currentPassword ?? "";
  const newPassword = input.newPassword ?? "";
  const confirmPassword = input.confirmPassword ?? "";

  if (newPassword.length < 8) {
    return { ok: false, error: "PASSWORD_TOO_SHORT" };
  }
  if (newPassword !== confirmPassword) {
    return { ok: false, error: "PASSWORD_MISMATCH" };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true }
  });
  if (!user) {
    return { ok: false, error: "USER_NOT_FOUND" };
  }

  if (user.passwordHash) {
    if (!currentPassword) {
      return { ok: false, error: "CURRENT_PASSWORD_REQUIRED" };
    }
    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      return { ok: false, error: "INVALID_CURRENT_PASSWORD" };
    }
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash }
  });

  revalidateAccountPaths();
  return { ok: true };
}

export async function disconnectGoogleAccountAction(): Promise<AccountSecurityActionResult> {
  const userId = await requireUserId();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      passwordHash: true,
      accounts: {
        select: { id: true, provider: true }
      }
    }
  });

  if (!user) {
    return { ok: false, error: "USER_NOT_FOUND" };
  }

  const googleAccounts = user.accounts.filter((acc) => acc.provider === "google");
  if (googleAccounts.length === 0) {
    return { ok: false, error: "GOOGLE_NOT_CONNECTED" };
  }

  const hasOtherOAuth = user.accounts.some((acc) => acc.provider !== "google");
  if (!user.passwordHash && !hasOtherOAuth) {
    return { ok: false, error: "SET_PASSWORD_FIRST" };
  }

  await prisma.account.deleteMany({
    where: { userId, provider: "google" }
  });

  revalidateAccountPaths();
  return { ok: true };
}

export async function revokeMobileSessionAction(
  sessionId: string
): Promise<AccountSecurityActionResult> {
  const userId = await requireUserId();
  const trimmedId = sessionId.trim();
  if (!trimmedId) {
    return { ok: false, error: "SESSION_NOT_FOUND" };
  }

  const deleted = await prisma.mobileSession.deleteMany({
    where: { id: trimmedId, userId }
  });

  if (deleted.count === 0) {
    return { ok: false, error: "SESSION_NOT_FOUND" };
  }

  revalidateAccountPaths();
  return { ok: true };
}

export async function revokeAllMobileSessionsAction(): Promise<AccountSecurityActionResult> {
  const userId = await requireUserId();

  await prisma.mobileSession.deleteMany({
    where: { userId }
  });

  revalidateAccountPaths();
  return { ok: true };
}

export async function revokeWebSessionAction(
  sessionId: string
): Promise<AccountSecurityActionResult> {
  const userId = await requireUserId();
  const currentSessionId = (await getCurrentSession())?.sessionId;
  const trimmedId = sessionId.trim();
  if (!trimmedId || trimmedId === currentSessionId) {
    return { ok: false, error: "SESSION_NOT_FOUND" };
  }

  const deleted = await prisma.webSession.deleteMany({
    where: { id: trimmedId, userId }
  });

  if (deleted.count === 0) {
    return { ok: false, error: "SESSION_NOT_FOUND" };
  }

  revalidateAccountPaths();
  return { ok: true };
}

export async function revokeOtherWebSessionsAction(): Promise<AccountSecurityActionResult> {
  const userId = await requireUserId();
  const currentSessionId = (await getCurrentSession())?.sessionId;

  await prisma.webSession.deleteMany({
    where: { userId, ...(currentSessionId ? { id: { not: currentSessionId } } : {}) }
  });

  revalidateAccountPaths();
  return { ok: true };
}

export async function deleteAccountAction(input: {
  currentPassword?: string;
  confirmEmail?: string;
}): Promise<AccountSecurityActionResult> {
  const userId = await requireUserId();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      email: true,
      image: true,
      passwordHash: true
    }
  });

  if (!user) {
    return { ok: false, error: "USER_NOT_FOUND" };
  }

  if (user.passwordHash) {
    if (!input.currentPassword) {
      return { ok: false, error: "CURRENT_PASSWORD_REQUIRED" };
    }
    const valid = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!valid) {
      return { ok: false, error: "INVALID_CURRENT_PASSWORD" };
    }
  } else {
    const expectedEmail = (user.email ?? "").trim().toLowerCase();
    const typedEmail = (input.confirmEmail ?? "").trim().toLowerCase();
    if (!expectedEmail || typedEmail !== expectedEmail) {
      return { ok: false, error: "EMAIL_CONFIRMATION_MISMATCH" };
    }
  }

  const [noteImages, noteAttachments, journalImages, journalAttachments] = await Promise.all([
    prisma.noteImage.findMany({
      where: { note: { userId } },
      select: { storageName: true }
    }),
    prisma.noteAttachment.findMany({
      where: { note: { userId } },
      select: { storageName: true }
    }),
    prisma.journalEntryImage.findMany({
      where: { journalEntry: { userId } },
      select: { storageName: true }
    }),
    prisma.journalEntryAttachment.findMany({
      where: { journalEntry: { userId } },
      select: { storageName: true }
    })
  ]);

  await prisma.user.delete({
    where: { id: userId }
  });

  const imageKeys = [
    ...noteImages.map((img) => img.storageName),
    ...journalImages.map((img) => img.storageName)
  ];
  const attachmentKeys = [
    ...noteAttachments.map((att) => att.storageName),
    ...journalAttachments.map((att) => att.storageName)
  ];

  await Promise.all([
    deleteStoredImages(imageKeys),
    deleteStoredAttachments(attachmentKeys),
    deleteManagedAvatarIfOwned(user.image)
  ]);

  revalidatePath("/");
  return { ok: true };
}
