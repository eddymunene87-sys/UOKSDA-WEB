import "server-only";

import {
  createHash,
  createHmac,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import {
  mkdir,
  rename,
  stat,
  unlink,
  writeFile,
} from "node:fs/promises";
import path from "node:path";

import {
  isAllowedDocumentExtension,
  isAllowedDocumentMimeType,
  isAllowedDocumentSize,
} from "./storage-policy";

import type {
  StorageDownloadOptions,
  StorageProvider,
  StorageUploadInput,
  StorageUploadResult,
} from "./storage-provider";

const MAX_DOWNLOAD_URL_SECONDS = 900;

function getRequiredSecret(): string {
  const secret = process.env.LOCAL_STORAGE_SIGNING_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "LOCAL_STORAGE_SIGNING_SECRET must contain at least 32 characters."
    );
  }

  return secret;
}

function getStorageRoot(): string {
  const configuredPath = process.env.LOCAL_STORAGE_DIR;

  return configuredPath
    ? path.resolve(configuredPath)
    : path.resolve(process.cwd(), ".private-storage");
}

function validateStorageKey(storageKey: string): string {
  if (
    !storageKey ||
    storageKey.startsWith("/") ||
    storageKey.includes("\\") ||
    storageKey.includes("\0")
  ) {
    throw new Error("Invalid storage key.");
  }

  const segments = storageKey.split("/");

  if (
    segments[0] !== "documents" ||
    segments.some(
      (segment) =>
        !segment || segment === "." || segment === ".."
    )
  ) {
    throw new Error("Invalid storage key.");
  }

  const root = getStorageRoot();
  const target = path.resolve(root, ...segments);
  const relativePath = path.relative(root, target);

  if (
    relativePath.startsWith("..") ||
    path.isAbsolute(relativePath)
  ) {
    throw new Error("Storage key resolves outside the storage directory.");
  }

  return target;
}

function sanitizeDownloadFileName(fileName: string): string {
  const baseName = path.basename(fileName);

  const sanitized = baseName
    .replace(/[\r\n\t"]/g, "_")
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
    .trim();

  return sanitized || "document";
}

function createSignature(
  storageKey: string,
  expiresAt: number,
  downloadFileName: string,
  secret: string
): string {
  const payload = `${storageKey}\n${expiresAt}\n${downloadFileName}`;

  return createHmac("sha256", secret)
    .update(payload)
    .digest("hex");
}

/**
 * Used by the protected download route to validate a signed URL.
 */
export function verifyLocalDownloadSignature(input: {
  storageKey: string;
  expiresAt: number;
  downloadFileName: string;
  signature: string;
}): boolean {
  if (
    !Number.isSafeInteger(input.expiresAt) ||
    input.expiresAt <= Math.floor(Date.now() / 1000)
  ) {
    return false;
  }

  try {
    validateStorageKey(input.storageKey);

    const expected = createSignature(
      input.storageKey,
      input.expiresAt,
      sanitizeDownloadFileName(input.downloadFileName),
      getRequiredSecret()
    );

    const expectedBuffer = Buffer.from(expected, "hex");
    const suppliedBuffer = Buffer.from(input.signature, "hex");

    return (
      expectedBuffer.length === suppliedBuffer.length &&
      timingSafeEqual(expectedBuffer, suppliedBuffer)
    );
  } catch {
    return false;
  }
}

/**
 * Used by the protected download route after signature verification.
 */
export function getLocalStorageFilePath(storageKey: string): string {
  return validateStorageKey(storageKey);
}

export class LocalStorageProvider implements StorageProvider {
  async uploadObject(
    input: StorageUploadInput
  ): Promise<StorageUploadResult> {
    const targetPath = validateStorageKey(input.storageKey);

    if (!isAllowedDocumentSize(input.contentLength)) {
      throw new Error("File size is not allowed.");
    }

    if (input.body.byteLength !== input.contentLength) {
      throw new Error("File content length does not match the supplied size.");
    }

    if (!isAllowedDocumentMimeType(input.contentType)) {
      throw new Error("File type is not allowed.");
    }

    const extension = path.posix.extname(input.storageKey);

    if (!isAllowedDocumentExtension(extension)) {
      throw new Error("File extension is not allowed.");
    }

    const body = Buffer.from(input.body);

    const checksum = createHash("sha256")
      .update(body)
      .digest("base64");

    if (input.checksum && input.checksum !== checksum) {
      throw new Error("File checksum verification failed.");
    }

    const directory = path.dirname(targetPath);
    const temporaryPath = `${targetPath}.${randomUUID()}.tmp`;

    await mkdir(directory, { recursive: true });

    try {
      await writeFile(temporaryPath, body, { flag: "wx" });
      await rename(temporaryPath, targetPath);
    } catch (error) {
      await unlink(temporaryPath).catch(() => undefined);
      throw error;
    }

    return {
      storageKey: input.storageKey,
      checksum,
    };
  }

  async createDownloadUrl(
    storageKey: string,
    options?: StorageDownloadOptions
  ): Promise<string> {
    const targetPath = validateStorageKey(storageKey);

    if (!(await this.objectExists(storageKey))) {
      throw new Error("The requested document does not exist.");
    }

    const requestedExpiry = options?.expiresInSeconds ?? 300;

    const expiresInSeconds = Math.max(
      1,
      Math.min(
        requestedExpiry,
        MAX_DOWNLOAD_URL_SECONDS
      )
    );

    const expiresAt =
      Math.floor(Date.now() / 1000) + expiresInSeconds;

    const downloadFileName = sanitizeDownloadFileName(
      options?.downloadFileName ?? path.basename(targetPath)
    );

    const signature = createSignature(
      storageKey,
      expiresAt,
      downloadFileName,
      getRequiredSecret()
    );

    const query = new URLSearchParams({
      key: storageKey,
      expires: String(expiresAt),
      filename: downloadFileName,
      signature,
    });

    return `/api/documents/download?${query.toString()}`;
  }

  async deleteObject(storageKey: string): Promise<void> {
    const targetPath = validateStorageKey(storageKey);

    await unlink(targetPath).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") {
        throw error;
      }
    });
  }

    async objectExists(storageKey: string): Promise<boolean> {
    const targetPath = validateStorageKey(storageKey);

        try {
            const fileStat = await stat(targetPath);
            return fileStat.isFile();
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === "ENOENT") {
            return false;
            }

            throw error;
        }
    }
}