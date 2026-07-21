export const MAX_NOTE_ATTACHMENTS = 10;
export const MAX_NOTE_ATTACHMENT_SIZE = 10 * 1024 * 1024;

export const BLOCKED_NOTE_ATTACHMENT_EXTENSIONS = [
  ".bat", ".cjs", ".cmd", ".com", ".cpl", ".exe", ".hta", ".jar", ".js", ".jse",
  ".mjs", ".msi", ".msp", ".pif", ".ps1", ".reg", ".scr", ".sh", ".vbs", ".vbe", ".wsf"
] as const;

export const BLOCKED_NOTE_ATTACHMENT_TYPES = [
  "application/x-msdownload",
  "application/x-msdos-program",
  "application/x-ms-installer",
  "application/x-sh",
  "text/javascript"
] as const;
