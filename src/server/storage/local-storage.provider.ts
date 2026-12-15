import "server-only";

import {
  createHash,
  randomUUID,
} from "node:crypto";
import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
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
import {
  createProtectedDownloadUrl,
  sanitizeDownloadFileName,
} from "./download-link";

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
    options: StorageDownloadOptions
  ): Promise<string> {
    const targetPath = validateStorageKey(storageKey);

    if (!(await this.objectExists(storageKey))) {
      throw new Error("The requested document does not exist.");
    }

    const downloadFileName = sanitizeDownloadFileName(
      options.downloadFileName ?? path.basename(targetPath)
    );
    return createProtectedDownloadUrl(storageKey, {
      ...options,
      downloadFileName,
    });
  }

  async downloadObject(storageKey: string) {
    const targetPath = validateStorageKey(storageKey);
    const fileStat = await stat(targetPath);

    if (!fileStat.isFile()) {
      throw new Error("The requested document is not a file.");
    }

    const stream = createReadStream(targetPath);

    return {
      body: Readable.toWeb(stream) as ReadableStream<Uint8Array>,
      contentLength: fileStat.size,
    };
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