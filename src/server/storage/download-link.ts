import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";
import path from "node:path";

import type { StorageDownloadOptions } from "./storage-provider";

const MAX_DOWNLOAD_URL_SECONDS = 900;

function getRequiredSecret(): string {
  const secret =
    process.env.DOCUMENT_DOWNLOAD_SECRET ??
    process.env.LOCAL_STORAGE_SIGNING_SECRET ??
    process.env.AUTH_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "DOCUMENT_DOWNLOAD_SECRET must contain at least 32 characters."
    );
  }

  return secret;
}

export function sanitizeDownloadFileName(fileName: string): string {
  const baseName = path.basename(fileName);
  const sanitized = baseName
    .replace(/[\r\n\t"]/g, "_")
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
    .trim();

  return sanitized || "document";
}

function createSignature(input: {
  storageKey: string;
  expiresAt: number;
  downloadFileName: string;
  documentId: string;
  versionId: string;
}): string {
  const payload = [
    input.storageKey,
    String(input.expiresAt),
    input.downloadFileName,
    input.documentId,
    input.versionId,
  ].join("\n");

  return createHmac("sha256", getRequiredSecret())
    .update(payload)
    .digest("hex");
}

export function createProtectedDownloadUrl(
  storageKey: string,
  options: StorageDownloadOptions
): string {
  const expiresInSeconds = Math.max(
    1,
    Math.min(
      options.expiresInSeconds ?? 300,
      MAX_DOWNLOAD_URL_SECONDS
    )
  );
  const expiresAt =
    Math.floor(Date.now() / 1000) + expiresInSeconds;
  const downloadFileName = sanitizeDownloadFileName(
    options.downloadFileName ?? "document"
  );
  const signature = createSignature({
    storageKey,
    expiresAt,
    downloadFileName,
    documentId: options.documentId,
    versionId: options.versionId,
  });
  const query = new URLSearchParams({
    key: storageKey,
    expires: String(expiresAt),
    filename: downloadFileName,
    documentId: options.documentId,
    versionId: options.versionId,
    signature,
  });

  return `/api/documents/download?${query.toString()}`;
}

export function verifyProtectedDownloadSignature(input: {
  storageKey: string;
  expiresAt: number;
  downloadFileName: string;
  documentId: string;
  versionId: string;
  signature: string;
}): boolean {
  if (
    !Number.isSafeInteger(input.expiresAt) ||
    input.expiresAt <= Math.floor(Date.now() / 1000) ||
    !input.documentId ||
    !input.versionId
  ) {
    return false;
  }

  try {
    const expected = createSignature({
      ...input,
      downloadFileName: sanitizeDownloadFileName(
        input.downloadFileName
      ),
    });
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
