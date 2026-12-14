
import "server-only";

import path from "node:path";
import { fileTypeFromBuffer } from "file-type";

import {
  isAllowedDocumentExtension,
  isAllowedDocumentMimeType,
  isAllowedDocumentSize,
} from "./storage-policy";

import { AppError } from "@/server/errors/app-error";

const EXTENSION_MIME_MAP: Record<string, string[]> = {
  ".pdf": ["application/pdf"],
  ".doc": ["application/msword"],
  ".docx": [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  ".xls": ["application/vnd.ms-excel"],
  ".xlsx": [
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ],
  ".ppt": ["application/vnd.ms-powerpoint"],
  ".pptx": [
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ],
  ".jpg": ["image/jpeg"],
  ".jpeg": ["image/jpeg"],
  ".png": ["image/png"],
};

export type ValidatedDocumentFile = {
  originalFileName: string;
  extension: string;
  mimeType: string;
  fileSize: number;
  checksum: string;
  body: Uint8Array;
};

export async function validateDocumentFile(
  file: File
): Promise<ValidatedDocumentFile> {
  if (!(file instanceof File)) {
    throw new AppError(
      "A valid file is required.",
      400,
      "INVALID_FILE"
    );
  }

  if (!isAllowedDocumentSize(file.size)) {
    throw new AppError(
      "The document must not exceed 20 MB.",
      400,
      "INVALID_FILE_SIZE"
    );
  }

  const originalFileName = path.basename(file.name);
  const extension = path.extname(originalFileName).toLowerCase();

  if (!isAllowedDocumentExtension(extension)) {
    throw new AppError(
      "This document extension is not allowed.",
      400,
      "INVALID_FILE_EXTENSION"
    );
  }

  const body = new Uint8Array(await file.arrayBuffer());

  if (body.byteLength !== file.size || body.byteLength === 0) {
    throw new AppError(
      "The uploaded file is empty or incomplete.",
      400,
      "INVALID_FILE_CONTENT"
    );
  }

  const detectedType = await fileTypeFromBuffer(body);

  if (!detectedType) {
    throw new AppError(
      "The file format could not be verified.",
      400,
      "UNRECOGNIZED_FILE_TYPE"
    );
  }

  const allowedMimeTypes = EXTENSION_MIME_MAP[extension];

  if (
    !allowedMimeTypes ||
    !allowedMimeTypes.includes(detectedType.mime) ||
    !isAllowedDocumentMimeType(detectedType.mime)
  ) {
    throw new AppError(
      "The file extension does not match its actual content.",
      400,
      "FILE_TYPE_MISMATCH"
    );
  }

  const { createHash } = await import("node:crypto");

  const checksum = createHash("sha256")
    .update(body)
    .digest("base64");

  return {
    originalFileName,
    extension,
    mimeType: detectedType.mime,
    fileSize: body.byteLength,
    checksum,
    body,
  };
}
