
import "server-only";

import { prisma } from "@/lib/db/prisma";
import { auditLogRepository } from "@/server/repositories/audit-log.repository";

import {
  DocumentScope,
  DocumentStatus,
  DocumentVisibility,
  DocumentVersionStatus,
} from "../../../generated/prisma/client";

export const documentRepository = {
  /**
   * Create a document record and its audit entry atomically.
   */
  create(data: {
    title: string;
    description?: string | null;
    category?: string | null;
    scope: DocumentScope;
    visibility?: DocumentVisibility;
    status?: DocumentStatus;
    uploaderId: string;
    departmentId?: string | null;
    ministryId?: string | null;
    docketId?: string | null;
  }) {
    return prisma.$transaction(async (tx) => {
      const document = await tx.document.create({
        data: {
          ...data,
        },
      });

      await auditLogRepository.createInTransaction(tx, {
        actorId: data.uploaderId,
        action: "DOCUMENT_CREATED",
        entityType: "DOCUMENT",
        entityId: document.id,
        details: {
          title: document.title,
          scope: document.scope,
          status: document.status,
          visibility: document.visibility,
        },
      });

      return document;
    });
  },

  /**
   * Create a document, its first version and its audit entry atomically.
   */
  createWithFirstVersion(data: {
    id: string;
    title: string;
    description?: string | null;
    category?: string | null;
    scope: DocumentScope;
    uploaderId: string;
    departmentId?: string | null;
    ministryId?: string | null;
    docketId?: string | null;
    originalFileName: string;
    storageKey: string;
    mimeType: string;
    fileSize: bigint;
    checksum?: string | null;
  }) {
    return prisma.$transaction(async (tx) => {
      const document = await tx.document.create({
        data: {
          id: data.id,
          title: data.title,
          description: data.description,
          category: data.category,
          scope: data.scope,
          uploaderId: data.uploaderId,
          departmentId: data.departmentId,
          ministryId: data.ministryId,
          docketId: data.docketId,
        },
      });

      const version = await tx.documentVersion.create({
        data: {
          documentId: document.id,
          versionNumber: 1,
          originalFileName: data.originalFileName,
          storageKey: data.storageKey,
          mimeType: data.mimeType,
          fileSize: data.fileSize,
          checksum: data.checksum,
          uploadedById: data.uploaderId,
        },
      });

      const result = await tx.document.update({
        where: {
          id: document.id,
        },
        data: {
          currentVersionId: version.id,
        },
        include: {
          currentVersion: true,
          uploader: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
          versions: {
            orderBy: {
              versionNumber: "desc",
            },
          },
        },
      });

      await auditLogRepository.createInTransaction(tx, {
        actorId: data.uploaderId,
        action: "DOCUMENT_CREATED",
        entityType: "DOCUMENT",
        entityId: document.id,
        details: {
          title: document.title,
          scope: document.scope,
          versionNumber: 1,
          originalFileName: data.originalFileName,
        },
      });

      return result;
    });
  },

  /**
   * Find a document by ID with its current version.
   */
  findById(id: string) {
    return prisma.document.findUnique({
      where: { id },
      include: {
        currentVersion: true,
        uploader: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
        versions: {
          orderBy: {
            versionNumber: "desc",
          },
        },
      },
    });
  },

  /**
   * Retrieve documents with optional filters.
   */
  findMany(
    filters: {
      scope?: DocumentScope;
      status?: DocumentStatus;
      visibility?: DocumentVisibility;
      uploaderId?: string;
      departmentId?: string;
      ministryId?: string;
      docketId?: string;
    } = {}
  ) {
    return prisma.document.findMany({
      where: filters,
      orderBy: {
        createdAt: "desc",
      },
      include: {
        currentVersion: true,
        uploader: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
    });
  },

  /**
   * Retrieve documents available for public display.
   */
  findPublishedPublic() {
    return prisma.document.findMany({
      where: {
        visibility: DocumentVisibility.PUBLIC,
        status: DocumentStatus.PUBLISHED,
        currentVersion: {
          is: {
            status: DocumentVersionStatus.ACTIVE,
          },
        },
      },
      orderBy: {
        publishedAt: "desc",
      },
      include: {
        currentVersion: true,
      },
    });
  },

  /**
   * Update document metadata or lifecycle fields.
   */
  update(
    id: string,
    data: {
      title?: string;
      description?: string | null;
      category?: string | null;
      visibility?: DocumentVisibility;
      status?: DocumentStatus;
      publishedAt?: Date | null;
      archivedAt?: Date | null;
    }
  ) {
    return prisma.document.update({
      where: { id },
      data,
    });
  },

  /**
   * Add a new document version without changing the current version.
   *
   * Retained for workflows that need to create a version separately.
   */
  createVersion(data: {
    documentId: string;
    versionNumber: number;
    originalFileName: string;
    storageKey: string;
    mimeType: string;
    fileSize: bigint;
    checksum?: string | null;
    uploadedById: string;
  }) {
    return prisma.documentVersion.create({
      data,
    });
  },

  /**
   * Create the next version and make it the current version atomically.
   *
   * A row-level lock prevents simultaneous uploads from calculating
   * the same next version number for one document.
   */
  createNextVersion(data: {
    documentId: string;
    originalFileName: string;
    storageKey: string;
    mimeType: string;
    fileSize: bigint;
    checksum?: string | null;
    uploadedById: string;
  }) {
    return prisma.$transaction(async (tx) => {
      // Lock this document until the transaction completes.
      await tx.$queryRaw`
        SELECT "id"
        FROM "Document"
        WHERE "id" = ${data.documentId}
        FOR UPDATE
      `;

      const document = await tx.document.findUnique({
        where: {
          id: data.documentId,
        },
        include: {
          currentVersion: true,
        },
      });

      if (!document) {
        throw new Error("Document not found.");
      }

      // Find the highest version number, including non-current versions.
      const latestVersion = await tx.documentVersion.findFirst({
        where: {
          documentId: document.id,
        },
        orderBy: {
          versionNumber: "desc",
        },
        select: {
          versionNumber: true,
        },
      });

      const nextVersionNumber =
        (latestVersion?.versionNumber ?? 0) + 1;

      // The current version must be active before it can be superseded.
      if (
        document.currentVersion &&
        document.currentVersion.status !== DocumentVersionStatus.ACTIVE
      ) {
        throw new Error(
          "The current document version is not active and cannot be superseded."
        );
      }

      // Preserve the previous version in the database.
      if (document.currentVersionId) {
        await tx.documentVersion.update({
          where: {
            id: document.currentVersionId,
          },
          data: {
            status: DocumentVersionStatus.SUPERSEDED,
          },
        });
      }

      // Create the new version.
      const newVersion = await tx.documentVersion.create({
        data: {
          documentId: document.id,
          versionNumber: nextVersionNumber,
          originalFileName: data.originalFileName,
          storageKey: data.storageKey,
          mimeType: data.mimeType,
          fileSize: data.fileSize,
          checksum: data.checksum,
          uploadedById: data.uploadedById,
          status: DocumentVersionStatus.ACTIVE,
        },
      });

      // Make the new version current.
      const result = await tx.document.update({
        where: {
          id: document.id,
        },
        data: {
          currentVersionId: newVersion.id,
        },
        include: {
          currentVersion: true,
          uploader: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
          versions: {
            orderBy: {
              versionNumber: "desc",
            },
          },
        },
      });

      // Record the version upload in the same transaction.
      await auditLogRepository.createInTransaction(tx, {
        actorId: data.uploadedById,
        action: "DOCUMENT_VERSION_UPLOADED",
        entityType: "DOCUMENT",
        entityId: document.id,
        details: {
          versionId: newVersion.id,
          versionNumber: newVersion.versionNumber,
          originalFileName: data.originalFileName,
          previousVersionId: document.currentVersionId,
        },
      });

      return result;
    });
  },

  /**
   * Find a document version by its ID.
   */
  findVersionById(id: string) {
    return prisma.documentVersion.findUnique({
      where: { id },
      include: {
        document: true,
      },
    });
  },

  /**
   * Set the current version of a document.
   */
  setCurrentVersion(documentId: string, versionId: string) {
    return prisma.document.update({
      where: { id: documentId },
      data: {
        currentVersionId: versionId,
      },
    });
  },

  /**
   * Update a version's status.
   */
  updateVersionStatus(
    id: string,
    status: DocumentVersionStatus
  ) {
    return prisma.documentVersion.update({
      where: { id },
      data: { status },
    });
  },

  /**
   * Create an explicit user access grant.
   */
  createAccessGrant(data: {
    documentId: string;
    userId: string;
    accessLevel?: "VIEW" | "DOWNLOAD" | "EDIT" | "MANAGE";
    expiresAt?: Date | null;
  }) {
    return prisma.documentAccessGrant.create({
      data,
    });
  },

  /**
   * Find an access grant for a user and document.
   */
  findAccessGrant(documentId: string, userId: string) {
    return prisma.documentAccessGrant.findUnique({
      where: {
        documentId_userId: {
          documentId,
          userId,
        },
      },
    });
  },
};
