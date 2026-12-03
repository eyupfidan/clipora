"use server";

import bcrypt from "bcryptjs";
import { randomBytes, createHash } from "crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { transferLegacyDataToUser } from "@/lib/auth/legacy-data";
import { consumeAuthAttempt, getClientIp } from "@/lib/auth/rate-limit";
import { isRegistrationAllowed } from "@/lib/auth/registration";
import { prisma } from "@/lib/database/prisma";
import { initializeDefaultLabels } from "@/lib/notes/default-labels";

function normalizeEmail(value: FormDataEntryValue | null) {
  return String(value ?? "").trim().toLowerCase();
}

function normalizeString(value: FormDataEntryValue | null) {
  return String(value ?? "").trim();
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export type AuthActionState = {
  ok?: boolean;
  error?: string;
  resetUrl?: string;
};

export async function registerUser(
  _state: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!(await isRegistrationAllowed())) {
    return { error: "Registration is disabled on this server." };
  }

  const name = normalizeString(formData.get("name"));
  const email = normalizeEmail(formData.get("email"));
  const password = String(formData.get("password") ?? "");

  if (!name || !email || !password) {
    return { error: "Please fill in all fields." };
  }

  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  if (!consumeAuthAttempt("register", getClientIp(await headers())).allowed) {
    return { error: "Too many attempts. Please try again later." };
  }

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash
      }
    });
    await transferLegacyDataToUser(user.id);
    await initializeDefaultLabels(user.id);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "An account with this email already exists." };
    }
    throw error;
  }

  redirect("/auth/login?registered=1");
}

export async function requestPasswordReset(
  _state: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = normalizeEmail(formData.get("email"));

  if (!email) {
    return { error: "Please enter your email address." };
  }

  if (!consumeAuthAttempt("password-reset", getClientIp(await headers()), email).allowed) {
    return { error: "Too many attempts. Please try again later." };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true }
  });

  if (!user) {
    return { ok: true };
  }

  await prisma.passwordResetToken.deleteMany({
    where: { userId: user.id }
  });

  const rawToken = randomBytes(32).toString("hex");
  const token = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 1000 * 60 * 30);

  await prisma.passwordResetToken.create({
    data: {
      token,
      userId: user.id,
      expiresAt
    }
  });

  return {
    ok: true,
    resetUrl: `/auth/reset-password?token=${rawToken}`
  };
}

export async function resetPassword(
  _state: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const rawToken = normalizeString(formData.get("token"));
  const password = String(formData.get("password") ?? "");

  if (!rawToken || !password) {
    return { error: "Please fill in all fields." };
  }

  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  const token = hashToken(rawToken);
  const resetToken = await prisma.passwordResetToken.findUnique({
    where: { token },
    select: {
      id: true,
      userId: true,
      expiresAt: true
    }
  });

  if (!resetToken || resetToken.expiresAt < new Date()) {
    return { error: "This reset link is invalid or expired." };
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: resetToken.userId },
      data: { passwordHash }
    }),
    prisma.passwordResetToken.delete({
      where: { id: resetToken.id }
    })
  ]);

  redirect("/auth/login?reset=1");
}
