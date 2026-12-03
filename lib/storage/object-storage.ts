import "server-only";

import {
  CreateBucketCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client
} from "@aws-sdk/client-s3";

type StorageConfig = {
  bucket: string;
  client: S3Client;
};

let storageConfig: StorageConfig | null = null;
let bucketPromise: Promise<void> | null = null;

export function usesObjectStorage() {
  return process.env.STORAGE_DRIVER?.toLocaleLowerCase("en-US") === "s3";
}

function getStorageConfig() {
  if (storageConfig) return storageConfig;

  const endpoint = process.env.S3_ENDPOINT;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;

  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error("S3_ENDPOINT, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY are required when STORAGE_DRIVER=s3.");
  }

  storageConfig = {
    bucket: process.env.S3_BUCKET || "clipora",
    client: new S3Client({
      endpoint,
      region: process.env.S3_REGION || "us-east-1",
      forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== "false",
      credentials: { accessKeyId, secretAccessKey }
    })
  };

  return storageConfig;
}

async function ensureBucket() {
  if (!bucketPromise) {
    bucketPromise = (async () => {
      const { bucket, client } = getStorageConfig();
      try {
        await client.send(new HeadBucketCommand({ Bucket: bucket }));
      } catch (error) {
        const statusCode = typeof error === "object" && error && "$metadata" in error
          ? (error.$metadata as { httpStatusCode?: number }).httpStatusCode
          : undefined;
        if (statusCode === 403) return;
        if (statusCode !== 404) throw error;
        await client.send(new CreateBucketCommand({ Bucket: bucket }));
      }
    })().catch((error) => {
      bucketPromise = null;
      throw error;
    });
  }

  await bucketPromise;
}

export async function putObject(key: string, body: Buffer, contentType: string) {
  await ensureBucket();
  const { bucket, client } = getStorageConfig();
  await client.send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: body,
    ContentLength: body.length,
    ContentType: contentType
  }));
}

export async function getObject(key: string) {
  const { bucket, client } = getStorageConfig();
  const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  if (!response.Body) throw new Error(`Stored object has no body: ${key}`);
  return Buffer.from(await response.Body.transformToByteArray());
}

export async function getObjectStream(key: string, range?: string) {
  const { bucket, client } = getStorageConfig();
  const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key, Range: range }));
  if (!response.Body) throw new Error(`Stored object has no body: ${key}`);
  return {
    body: response.Body.transformToWebStream(),
    contentLength: response.ContentLength,
    contentRange: response.ContentRange
  };
}

export async function deleteObjects(keys: string[]) {
  if (keys.length === 0) return;
  const { bucket, client } = getStorageConfig();

  for (let index = 0; index < keys.length; index += 1000) {
    const batch = keys.slice(index, index + 1000);
    await client.send(new DeleteObjectsCommand({
      Bucket: bucket,
      Delete: {
        Objects: batch.map((Key) => ({ Key })),
        Quiet: true
      }
    }));
  }
}
