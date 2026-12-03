"use server";

import { revalidatePath } from "next/cache";
import { requireUserId } from "@/lib/auth/current-user";
import { prisma } from "@/lib/database/prisma";
import { createShareToken, SHARE_EXPIRY_OPTIONS, type ShareExpiryDays } from "@/lib/notes/share";

export type NoteShareState = {
  token: string | null;
  expiresAt: string | null;
};

type ShareResult = { ok: true; share: NoteShareState } | { ok: false; error: string };

function toState(note: { shareToken: string | null; shareExpiresAt: Date | null }): NoteShareState {
  const expired = note.shareExpiresAt !== null && note.shareExpiresAt.getTime() <= Date.now();
  return {
    token: expired ? null : note.shareToken,
    expiresAt: expired ? null : note.shareExpiresAt?.toISOString() ?? null
  };
}

export async function getNoteShare(noteId: string): Promise<ShareResult> {
  const userId = await requireUserId();
  const note = await prisma.note.findFirst({
    where: { id: noteId, userId },
    select: { shareToken: true, shareExpiresAt: true }
  });
  if (!note) return { ok: false, error: "NOT_FOUND" };
  return { ok: true, share: toState(note) };
}

export async function enableNoteShare(noteId: string, expiresInDays: ShareExpiryDays): Promise<ShareResult> {
  const userId = await requireUserId();
  if (!SHARE_EXPIRY_OPTIONS.includes(expiresInDays)) return { ok: false, error: "INVALID_EXPIRY" };

  const note = await prisma.note.findFirst({
    where: { id: noteId, userId, isDeleted: false },
    select: { id: true, shareToken: true, shareExpiresAt: true }
  });
  if (!note) return { ok: false, error: "NOT_FOUND" };

  const shareExpiresAt = expiresInDays === 0 ? null : new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);
  const current = toState(note);
  const updated = await prisma.note.update({
    where: { id: note.id },
    data: { shareToken: current.token ?? createShareToken(), shareExpiresAt },
    select: { shareToken: true, shareExpiresAt: true }
  });

  revalidatePath("/s/[token]", "page");
  return { ok: true, share: toState(updated) };
}

export async function disableNoteShare(noteId: string): Promise<ShareResult> {
  const userId = await requireUserId();
  const { count } = await prisma.note.updateMany({
    where: { id: noteId, userId },
    data: { shareToken: null, shareExpiresAt: null }
  });
  if (count === 0) return { ok: false, error: "NOT_FOUND" };

  revalidatePath("/s/[token]", "page");
  return { ok: true, share: { token: null, expiresAt: null } };
}
