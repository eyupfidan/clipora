"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BLOCKED_NOTE_ATTACHMENT_EXTENSIONS,
  BLOCKED_NOTE_ATTACHMENT_TYPES,
  MAX_NOTE_ATTACHMENTS,
  MAX_NOTE_ATTACHMENT_SIZE
} from "@/lib/notes/attachment-constants";
import type { NoteAttachmentSummary } from "@/types/note";

export type PendingNoteAttachment = { id: string; file: File; src: string };
export type NoteAttachmentDraftError = "count" | "size" | "type";
const EMPTY_ATTACHMENTS: NoteAttachmentSummary[] = [];

function isBlocked(file: File) {
  const extension = `.${file.name.split(".").pop()?.toLocaleLowerCase("en-US")}`;
  return BLOCKED_NOTE_ATTACHMENT_EXTENSIONS.includes(extension as (typeof BLOCKED_NOTE_ATTACHMENT_EXTENSIONS)[number]) ||
    BLOCKED_NOTE_ATTACHMENT_TYPES.includes(file.type as (typeof BLOCKED_NOTE_ATTACHMENT_TYPES)[number]);
}

export function useNoteAttachmentDraft(initialAttachments: NoteAttachmentSummary[] = EMPTY_ATTACHMENTS) {
  const [storedAttachments, setStoredAttachments] = useState(initialAttachments);
  const [pendingAttachments, setPendingAttachments] = useState<PendingNoteAttachment[]>([]);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const objectUrlsRef = useRef(new Set<string>());
  const progressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
      if (progressTimerRef.current) window.clearInterval(progressTimerRef.current);
    };
  }, []);

  const addAttachmentFiles = useCallback((fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (storedAttachments.length + pendingAttachments.length + files.length > MAX_NOTE_ATTACHMENTS) return "count" satisfies NoteAttachmentDraftError;
    if (files.some(isBlocked)) return "type" satisfies NoteAttachmentDraftError;
    if (files.some((file) => file.size > MAX_NOTE_ATTACHMENT_SIZE)) return "size" satisfies NoteAttachmentDraftError;

    setPendingAttachments((current) => [...current, ...files.map((file) => {
      const src = URL.createObjectURL(file);
      objectUrlsRef.current.add(src);
      return { id: crypto.randomUUID(), file, src };
    })]);
    return null;
  }, [pendingAttachments.length, storedAttachments.length]);

  function removeStoredAttachment(id: string) {
    setStoredAttachments((current) => current.filter((attachment) => attachment.id !== id));
  }

  function removePendingAttachment(id: string) {
    setPendingAttachments((current) => {
      const removed = current.find((attachment) => attachment.id === id);
      if (removed) {
        URL.revokeObjectURL(removed.src);
        objectUrlsRef.current.delete(removed.src);
      }
      setUploadProgress((progress) => {
        const nextProgress = { ...progress };
        delete nextProgress[id];
        return nextProgress;
      });
      return current.filter((attachment) => attachment.id !== id);
    });
  }

  const resetAttachments = useCallback(() => {
    pendingAttachments.forEach((attachment) => URL.revokeObjectURL(attachment.src));
    objectUrlsRef.current.clear();
    setPendingAttachments([]);
    setStoredAttachments(initialAttachments);
    setUploadProgress({});
    if (progressTimerRef.current) {
      window.clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
  }, [initialAttachments, pendingAttachments]);

  const startAttachmentUploadProgress = useCallback(() => {
    if (progressTimerRef.current) window.clearInterval(progressTimerRef.current);
    setUploadProgress(Object.fromEntries(pendingAttachments.map((attachment) => [attachment.id, 0])));
    if (pendingAttachments.length === 0) return;

    progressTimerRef.current = window.setInterval(() => {
      setUploadProgress((current) => Object.fromEntries(
        pendingAttachments.map((attachment) => {
          const value = current[attachment.id] ?? 0;
          return [attachment.id, Math.min(92, value + Math.max(1, Math.ceil((100 - value) * 0.08)))];
        })
      ));
    }, 180);
  }, [pendingAttachments]);

  const completeAttachmentUploadProgress = useCallback(() => {
    if (progressTimerRef.current) {
      window.clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    setUploadProgress(Object.fromEntries(pendingAttachments.map((attachment) => [attachment.id, 100])));
  }, [pendingAttachments]);

  const resetAttachmentUploadProgress = useCallback(() => {
    if (progressTimerRef.current) {
      window.clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    setUploadProgress(Object.fromEntries(pendingAttachments.map((attachment) => [attachment.id, 0])));
  }, [pendingAttachments]);

  function createAttachmentFormData() {
    const formData = new FormData();
    pendingAttachments.forEach((attachment) => formData.append("attachments", attachment.file));
    return formData;
  }

  function syncSavedAttachments(nextStoredAttachments: NoteAttachmentSummary[], savedPendingIds: string[]) {
    const savedIds = new Set(savedPendingIds);
    setPendingAttachments((current) => current.filter((attachment) => {
      if (!savedIds.has(attachment.id)) return true;
      URL.revokeObjectURL(attachment.src);
      objectUrlsRef.current.delete(attachment.src);
      return false;
    }));
    setStoredAttachments(nextStoredAttachments);
    setUploadProgress({});
  }

  return {
    storedAttachments,
    pendingAttachments,
    uploadProgress,
    addAttachmentFiles,
    removeStoredAttachment,
    removePendingAttachment,
    resetAttachments,
    startAttachmentUploadProgress,
    completeAttachmentUploadProgress,
    resetAttachmentUploadProgress,
    createAttachmentFormData,
    syncSavedAttachments
  };
}
