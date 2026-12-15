
import "server-only";

import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

import type {
  StorageProvider,
  StorageUploadInput,
  StorageUploadResult,
  StorageDownloadOptions,
} from "@/server/storage/storage-provider";
import { createProtectedDownloadUrl } from "./download-link";

function getRequiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is not configured.`);
  }

  return value;
}

function createR2Client() {
  const accountId = getRequiredEnv("R2_ACCOUNT_ID");

  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: getRequiredEnv("R2_ACCESS_KEY_ID"),
      secretAccessKey: getRequiredEnv("R2_SECRET_ACCESS_KEY"),
    },
  });
}

function getBucketName(): string {
  return getRequiredEnv("R2_BUCKET_NAME");
}

function validateStorageKey(storageKey: string) {
  if (
    !storageKey ||
    storageKey.startsWith("/") ||
    storageKey.includes("\\") ||
    storageKey.includes("\0") ||
    storageKey.split("/").some(
      (segment) =>
        !segment || segment === "." || segment === ".."
    ) ||
    storageKey.split("/")[0] !== "documents"
  ) {
    throw new Error("Invalid storage key.");
  }
}

export class R2StorageProvider implements StorageProvider {
  private readonly client = createR2Client();

  async uploadObject(
    input: StorageUploadInput
  ): Promise<StorageUploadResult> {
    validateStorageKey(input.storageKey);

    if (
      input.contentLength <= 0 ||
      input.contentLength > 20 * 1024 * 1024
    ) {
      throw new Error("Invalid upload size.");
    }

    await this.client.send(
      new PutObjectCommand({
        Bucket: getBucketName(),
        Key: input.storageKey,
        Body: input.body,
        ContentType: input.contentType,
        ContentLength: input.contentLength,
        ChecksumSHA256: input.checksum,
      })
    );

    return {
      storageKey: input.storageKey,
      checksum: input.checksum,
    };
  }

  async createDownloadUrl(
    storageKey: string,
    options: StorageDownloadOptions
  ): Promise<string> {
    validateStorageKey(storageKey);

    if (!(await this.objectExists(storageKey))) {
      throw new Error("The requested document does not exist.");
    }

    return createProtectedDownloadUrl(storageKey, options);
  }

  async downloadObject(storageKey: string) {
    validateStorageKey(storageKey);

    const result = await this.client.send(
      new GetObjectCommand({
        Bucket: getBucketName(),
        Key: storageKey,
      })
    );

    if (!result.Body) {
      throw new Error("The requested document has no content.");
    }

    return {
      body: result.Body.transformToWebStream(),
      contentLength: result.ContentLength,
    };
  }

  async deleteObject(storageKey: string): Promise<void> {
    validateStorageKey(storageKey);

    await this.client.send(
      new DeleteObjectCommand({
        Bucket: getBucketName(),
        Key: storageKey,
      })
    );
  }

  async objectExists(storageKey: string): Promise<boolean> {
    validateStorageKey(storageKey);

    try {
      await this.client.send(
        new HeadObjectCommand({
          Bucket: getBucketName(),
          Key: storageKey,
        })
      );

      return true;
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "$metadata" in error &&
        typeof error.$metadata === "object" &&
        error.$metadata !== null &&
        "httpStatusCode" in error.$metadata &&
        error.$metadata.httpStatusCode === 404
      ) {
        return false;
      }

      throw error;
    }
  }
}
