export type ByteRange = { start: number; end: number };

export const SINGLE_BYTE_RANGE_PATTERN = /^bytes=(\d*)-(\d*)$/;

export function parseByteRange(header: string | null | undefined, size: number): ByteRange | "unsatisfiable" | null {
  const match = header?.trim().match(SINGLE_BYTE_RANGE_PATTERN);
  if (!match || (!match[1] && !match[2])) return null;

  if (!match[1]) {
    const suffixLength = Number(match[2]);
    if (suffixLength === 0 || size === 0) return "unsatisfiable";
    return { start: Math.max(size - suffixLength, 0), end: size - 1 };
  }

  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (start >= size || start > end) return "unsatisfiable";
  return { start, end };
}
