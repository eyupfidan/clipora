"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ACCEPTED_NOTE_IMAGE_TYPES,
  MAX_NOTE_IMAGES,
  MAX_NOTE_IMAGE_SIZE
} from "@/lib/notes/image-constants";
import type { NoteImageSummary } from "@/types/note";

export type PendingNoteImage = {
  id: string;
  file: File;
  src: string;
};

export type NoteImageDraftError = "count" | "size" | "type";

const EMPTY_NOTE_IMAGES: NoteImageSummary[] = [];

export function useNoteImageDraft(initialImages: NoteImageSummary[] = EMPTY_NOTE_IMAGES) {
  const [storedImages, setStoredImages] = useState(initialImages);
  const [pendingImages, setPendingImages] = useState<PendingNoteImage[]>([]);
  const objectUrlsRef = useRef(new Set<string>());

  useEffect(() => {
    const objectUrls = objectUrlsRef.current;
    return () => {
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
      objectUrls.clear();
    };
  }, []);

  const addFiles = useCallback(
    (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (storedImages.length + pendingImages.length + files.length > MAX_NOTE_IMAGES) {
        return "count" satisfies NoteImageDraftError;
      }
      if (files.some((file) => !ACCEPTED_NOTE_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_NOTE_IMAGE_TYPES)[number]))) {
        return "type" satisfies NoteImageDraftError;
      }
      if (files.some((file) => file.size > MAX_NOTE_IMAGE_SIZE)) {
        return "size" satisfies NoteImageDraftError;
      }

      const nextImages = files.map((file) => {
        const src = URL.createObjectURL(file);
        objectUrlsRef.current.add(src);
        return { id: crypto.randomUUID(), file, src };
      });
      setPendingImages((current) => [...current, ...nextImages]);
      return null;
    },
    [pendingImages.length, storedImages.length]
  );

  function removeStoredImage(id: string) {
    setStoredImages((current) => current.filter((image) => image.id !== id));
  }

  function removePendingImage(id: string) {
    setPendingImages((current) => {
      const removedImage = current.find((image) => image.id === id);
      if (removedImage) {
        URL.revokeObjectURL(removedImage.src);
        objectUrlsRef.current.delete(removedImage.src);
      }
      return current.filter((image) => image.id !== id);
    });
  }

  const resetImages = useCallback(() => {
    pendingImages.forEach((image) => URL.revokeObjectURL(image.src));
    objectUrlsRef.current.clear();
    setPendingImages([]);
    setStoredImages(initialImages);
  }, [initialImages, pendingImages]);

  function createImageFormData() {
    const formData = new FormData();
    pendingImages.forEach((image) => formData.append("images", image.file));
    return formData;
  }

  function syncSavedImages(nextStoredImages: NoteImageSummary[], savedPendingIds: string[]) {
    const savedIds = new Set(savedPendingIds);
    setPendingImages((current) => current.filter((image) => {
      if (!savedIds.has(image.id)) return true;
      URL.revokeObjectURL(image.src);
      objectUrlsRef.current.delete(image.src);
      return false;
    }));
    setStoredImages(nextStoredImages);
  }

  return {
    storedImages,
    pendingImages,
    addFiles,
    removeStoredImage,
    removePendingImage,
    resetImages,
    createImageFormData,
    syncSavedImages
  };
}
