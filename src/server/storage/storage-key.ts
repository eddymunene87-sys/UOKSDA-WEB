
import "server-only";

import { randomUUID } from "node:crypto";
import {
  isAllowedDocumentExtension,
} from "@/server/storage/storage-policy";

export function createDocumentStorageKey(
  documentId: string,
  originalFileName: string
): string {
  if (!documentId.trim()) {
    throw new Error("Document ID is required.");
  }

  if (!originalFileName.trim()) {
    throw new Error("Original file name is required.");
  }

  if (!isAllowedDocumentExtension(originalFileName)) {
    throw new Error("File extension is not allowed.");
  }

  const extension = originalFileName
    .slice(originalFileName.lastIndexOf("."))
    .toLowerCase();

  return `documents/${encodeURIComponent(documentId)}/${randomUUID()}${extension}`;
}
