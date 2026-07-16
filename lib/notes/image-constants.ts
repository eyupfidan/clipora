export const ACCEPTED_NOTE_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif"
] as const;

export const NOTE_IMAGE_ACCEPT = ACCEPTED_NOTE_IMAGE_TYPES.join(",");
export const MAX_NOTE_IMAGE_SIZE = 4 * 1024 * 1024;
export const MAX_NOTE_IMAGES = 6;
