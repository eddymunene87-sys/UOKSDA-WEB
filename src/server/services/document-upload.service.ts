
import "server-only";

import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/db/prisma";
import { AppError } from "@/server/errors/app-error";
import { documentRepository } from "@/server/repositories/document.repository";
import { validateDocumentFile } from "@/server/storage/file-validation";
import { createDocumentStorageKey } from "@/server/storage/storage-key";
import { getStorageProvider } from "@/server/storage/storage-provider.factory";

import {
  DocumentScope,
  DocumentStatus,
  UserStatus,
} from "../../../generated/prisma/client";

export type DocumentUploadActor = {
  id: string;
};

export type UploadDocumentInput = {
  title: string;
  description?: string | null;
  category?: string | null;
  scope: DocumentScope;
  departmentId?: string | null;
  ministryId?: string | null;
  docketId?: string | null;
  file: File;
};

export type UploadNewDocumentVersionInput = {
  documentId: string;
  file: File;
};

async function getActiveUploader(actor: DocumentUploadActor) {
  const user = await prisma.user.findUnique({
    where: { id: actor.id },
    select: { id: true, status: true },
  });

  if (!user || user.status !== UserStatus.ACTIVE) {
    throw new AppError(
      "Your account is not active or could not be found.",
      403,
      "INACTIVE_ACCOUNT"
    );
  }

  return user;
}

function validateDocumentScope(input: UploadDocumentInput): void {
  const hasDepartment = Boolean(input.departmentId);
  const hasMinistry = Boolean(input.ministryId);
  const hasDocket = Boolean(input.docketId);

  switch (input.scope) {
    case DocumentScope.CHURCH:
      if (hasDepartment || hasMinistry || hasDocket) {
        throw new AppError(
          "Church-wide documents cannot have department, ministry or docket assignments.",
          400,
          "INVALID_DOCUMENT_SCOPE"
        );
      }
      break;

    case DocumentScope.DEPARTMENT:
      if (!hasDepartment || hasMinistry || hasDocket) {
        throw new AppError(
          "A department document must have only a department assignment.",
          400,
          "INVALID_DOCUMENT_SCOPE"
        );
      }
      break;

    case DocumentScope.MINISTRY:
      if (!hasMinistry || hasDepartment || hasDocket) {
        throw new AppError(
          "A ministry document must have only a ministry assignment.",
          400,
          "INVALID_DOCUMENT_SCOPE"
        );
      }
      break;

    case DocumentScope.DOCKET:
      if (!hasDocket || hasDepartment || hasMinistry) {
        throw new AppError(
          "A docket document must have only a docket assignment.",
          400,
          "INVALID_DOCUMENT_SCOPE"
        );
      }
      break;

    default:
      throw new AppError(
        "The selected document scope is invalid.",
        400,
        "INVALID_DOCUMENT_SCOPE"
      );
  }
}

/**
 * Remove a stored file when its corresponding database operation fails.
 */
async function cleanupStoredFile(
  storageProvider: ReturnType<typeof getStorageProvider>,
  storageKey: string,
  operation: string
): Promise<void> {
  try {
    await storageProvider.deleteObject(storageKey);
  } catch (cleanupError) {
    console.error(
      `Document storage cleanup failed after ${operation}.`,
      { storageKey, cleanupError }
    );
  }
}

/**
 * Upload a new document and create its first version.
 */
export async function uploadDocument(
  actor: DocumentUploadActor,
  input: UploadDocumentInput
) {
  const uploader = await getActiveUploader(actor);

  validateDocumentScope(input);

  const title = input.title.trim();

  if (!title) {
    throw new AppError(
      "A document title is required.",
      400,
      "INVALID_DOCUMENT_TITLE"
    );
  }

  const validatedFile = await validateDocumentFile(input.file);

  const documentId = randomUUID();

  const storageKey = createDocumentStorageKey(
    documentId,
    validatedFile.originalFileName
  );

  const storageProvider = getStorageProvider();

  await storageProvider.uploadObject({
    storageKey,
    body: validatedFile.body,
    contentType: validatedFile.mimeType,
    contentLength: validatedFile.fileSize,
    checksum: validatedFile.checksum,
  });

  try {
    return await documentRepository.createWithFirstVersion({
      id: documentId,
      title,
      description: input.description?.trim() || null,
      category: input.category?.trim() || null,
      scope: input.scope,
      uploaderId: uploader.id,
      departmentId: input.departmentId ?? null,
      ministryId: input.ministryId ?? null,
      docketId: input.docketId ?? null,
      originalFileName: validatedFile.originalFileName,
      storageKey,
      mimeType: validatedFile.mimeType,
      fileSize: BigInt(validatedFile.fileSize),
      checksum: validatedFile.checksum,
    });
  } catch (databaseError) {
    await cleanupStoredFile(
      storageProvider,
      storageKey,
      "initial document creation"
    );

    throw databaseError;
  }
}

/**
 * Upload a new version of an existing document.
 *
 * Only DRAFT and REJECTED documents are accepted at this stage.
 * Published-document replacement will require a defined approval workflow.
 */
export async function uploadNewDocumentVersion(
  actor: DocumentUploadActor,
  input: UploadNewDocumentVersionInput
) {
  const uploader = await getActiveUploader(actor);

  if (!input.documentId.trim()) {
    throw new AppError(
      "A document ID is required.",
      400,
      "INVALID_DOCUMENT_ID"
    );
  }

  const document = await documentRepository.findById(
    input.documentId
  );

  if (!document) {
    throw new AppError(
      "The requested document could not be found.",
      404,
      "DOCUMENT_NOT_FOUND"
    );
  }

  if (
    document.status !== DocumentStatus.DRAFT &&
    document.status !== DocumentStatus.REJECTED
  ) {

    if (
    document.uploaderId !== uploader.id &&
    (await prisma.user.findUnique({
        where: { id: uploader.id },
        select: { role: true },
    }))?.role !== "SYSTEM_ADMINISTRATOR"
    ) {
    throw new AppError(
        "You cannot upload a new version of another user's document.",
        403,
        "DOCUMENT_VERSION_UPLOAD_FORBIDDEN"
    );
    }
  }

  const validatedFile = await validateDocumentFile(input.file);

  const storageKey = createDocumentStorageKey(
    document.id,
    validatedFile.originalFileName
  );

  const storageProvider = getStorageProvider();

  await storageProvider.uploadObject({
    storageKey,
    body: validatedFile.body,
    contentType: validatedFile.mimeType,
    contentLength: validatedFile.fileSize,
    checksum: validatedFile.checksum,
  });

  try {
    return await documentRepository.createNextVersion({
      documentId: document.id,
      originalFileName: validatedFile.originalFileName,
      storageKey,
      mimeType: validatedFile.mimeType,
      fileSize: BigInt(validatedFile.fileSize),
      checksum: validatedFile.checksum,
      uploadedById: uploader.id,
    });
  } catch (databaseError) {
    await cleanupStoredFile(
      storageProvider,
      storageKey,
      "document version creation"
    );

    throw databaseError;
  }
}
