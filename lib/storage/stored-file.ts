import "server-only";

import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { parseByteRange, SINGLE_BYTE_RANGE_PATTERN } from "@/lib/storage/byte-range";
import { getObjectStream, usesObjectStorage } from "@/lib/storage/object-storage";

export type StoredFileLocation = {
  objectKey: string;
  localPath: string;
};

export type StoredFile = {
  status: 200 | 206 | 416;
  body: ReadableStream | null;
  headers: Record<string, string>;
};

function getHttpStatus(error: unknown) {
  return typeof error === "object" && error && "$metadata" in error
    ? (error.$metadata as { httpStatusCode?: number }).httpStatusCode
    : undefined;
}

export async function openStoredFile(location: StoredFileLocation, rangeHeader?: string | null): Promise<StoredFile> {
  const requestedRange = rangeHeader?.trim();

  if (usesObjectStorage()) {
    const objectRange = requestedRange && SINGLE_BYTE_RANGE_PATTERN.test(requestedRange) ? requestedRange : undefined;
    try {
      const object = await getObjectStream(location.objectKey, objectRange);
      return {
        status: object.contentRange ? 206 : 200,
        body: object.body,
        headers: {
          "Accept-Ranges": "bytes",
          ...(object.contentLength !== undefined ? { "Content-Length": String(object.contentLength) } : {}),
          ...(object.contentRange ? { "Content-Range": object.contentRange } : {})
        }
      };
    } catch (error) {
      if (getHttpStatus(error) === 416) {
        return { status: 416, body: null, headers: { "Accept-Ranges": "bytes" } };
      }
    }
  }

  const { size } = await stat(location.localPath);
  const range = parseByteRange(requestedRange, size);

  if (range === "unsatisfiable") {
    return {
      status: 416,
      body: null,
      headers: { "Accept-Ranges": "bytes", "Content-Range": `bytes */${size}` }
    };
  }

  const stream = createReadStream(location.localPath, range ?? undefined);
  return {
    status: range ? 206 : 200,
    body: Readable.toWeb(stream) as ReadableStream,
    headers: {
      "Accept-Ranges": "bytes",
      "Content-Length": String(range ? range.end - range.start + 1 : size),
      ...(range ? { "Content-Range": `bytes ${range.start}-${range.end}/${size}` } : {})
    }
  };
}

export function storedFileResponse(file: StoredFile, headers: Record<string, string>) {
  return new Response(file.body, {
    status: file.status,
    headers: { ...headers, ...file.headers }
  });
}
