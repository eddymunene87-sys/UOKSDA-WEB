
import "server-only";

import {
  AppointmentStatus,
  DocumentAccessLevel,
  DocumentScope,
  DocumentStatus,
  DocumentVisibility,
  DocumentVersionStatus,
  UserRole,
  UserStatus,
  type Prisma,
} from "../../../generated/prisma/client";

import { prisma } from "@/lib/db/prisma";
import { documentRepository } from "@/server/repositories/document.repository";
import { userRepository } from "@/server/repositories/user.repository";
import { auditLogRepository } from "@/server/repositories/audit-log.repository";
import { AppError } from "@/server/errors/app-error";
import { getStorageProvider } from "@/server/storage/storage-provider.factory";

type DocumentActor = {
  id: string;
  role: UserRole;
};

type CreateDocumentInput = {
  title: string;
  description?: string | null;
  category?: string | null;
  scope: DocumentScope;
  departmentId?: string | null;
  ministryId?: string | null;
  docketId?: string | null;
};

type DocumentAction = "APPROVE" | "REJECT" | "PUBLISH";

const accessRank: Record<DocumentAccessLevel, number> = {
  VIEW: 1,
  DOWNLOAD: 2,
  EDIT: 3,
  MANAGE: 4,
};

/**
 * Strict title matching after normalization.
 * This deliberately avoids fuzzy substring matching.
 */
function normalizePositionTitle(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ");
}

const positionTitles: Record<DocumentScope, string[]> = {
  CHURCH: ["first elder"],
  DEPARTMENT: ["hod", "head of department", "department head"],
  MINISTRY: ["ministry head", "head of ministry"],
  DOCKET: ["docket leader"],
};

function validateScope(input: CreateDocumentInput): void {
  const hasDepartment = Boolean(input.departmentId);
  const hasMinistry = Boolean(input.ministryId);
  const hasDocket = Boolean(input.docketId);

  const valid =
    (input.scope === DocumentScope.CHURCH &&
      !hasDepartment && !hasMinistry && !hasDocket) ||
    (input.scope === DocumentScope.DEPARTMENT &&
      hasDepartment && !hasMinistry && !hasDocket) ||
    (input.scope === DocumentScope.MINISTRY &&
      !hasDepartment && hasMinistry && !hasDocket) ||
    (input.scope === DocumentScope.DOCKET &&
      !hasDepartment && !hasMinistry && hasDocket);

  if (!valid) {
    throw new AppError(
      "The document scope does not match its department, ministry, or docket.",
      400,
      "INVALID_DOCUMENT_SCOPE"
    );
  }
}

async function getActiveActor(actorId: string) {
  const actor = await userRepository.findById(actorId);

  if (!actor || actor.status !== UserStatus.ACTIVE) {
    throw new AppError(
      "An active user account is required.",
      403,
      "ACTIVE_ACCOUNT_REQUIRED"
    );
  }

  return actor;
}

async function assertCanManageDocument(
  documentId: string,
  actor: DocumentActor
) {
  const document = await documentRepository.findById(documentId);

  if (!document) {
    throw new AppError("Document not found.", 404, "DOCUMENT_NOT_FOUND");
  }

  const isAdministrator =
    actor.role === UserRole.SYSTEM_ADMINISTRATOR;

  const isUploader = document.uploaderId === actor.id;

  if (!isAdministrator && !isUploader) {
    throw new AppError(
      "You do not have permission to manage this document.",
      403,
      "DOCUMENT_MANAGEMENT_FORBIDDEN"
    );
  }

  return document;
}

function matchesAppointmentScope(
  appointment: {
    scope: string;
    departmentId: string | null;
    ministryId: string | null;
    docketId: string | null;
    positionTitle: string;
  },
  document: {
    scope: DocumentScope;
    departmentId: string | null;
    ministryId: string | null;
    docketId: string | null;
  }
): boolean {
  if (appointment.scope !== document.scope) return false;

  const allowedTitles = positionTitles[document.scope];
  const actualTitle = normalizePositionTitle(appointment.positionTitle);

  if (!allowedTitles.includes(actualTitle)) return false;

  switch (document.scope) {
    case DocumentScope.CHURCH:
      return (
        !appointment.departmentId &&
        !appointment.ministryId &&
        !appointment.docketId
      );

    case DocumentScope.DEPARTMENT:
      return appointment.departmentId === document.departmentId;

    case DocumentScope.MINISTRY:
      return appointment.ministryId === document.ministryId;

    case DocumentScope.DOCKET:
      return appointment.docketId === document.docketId;

    default:
      return false;
  }
}

/**
 * Checks the actual appointment, its status and its date validity.
 * The seven-day grace period is not treated as ordinary approval authority.
 */
async function assertScopeLeader(
  tx: Prisma.TransactionClient,
  actorId: string,
  document: {
    scope: DocumentScope;
    departmentId: string | null;
    ministryId: string | null;
    docketId: string | null;
  }
): Promise<void> {
  const now = new Date();

  const appointments = await tx.leadershipAppointment.findMany({
    where: {
      userId: actorId,
      status: AppointmentStatus.ACTIVE,
      startsAt: { lte: now },
      termEndsAt: { gte: now },
    },
  });

  const hasAuthority = appointments.some((appointment) =>
    matchesAppointmentScope(appointment, document)
  );

  if (!hasAuthority) {
    throw new AppError(
      "You are not the currently appointed leader responsible for this document's scope.",
      403,
      "DOCUMENT_SCOPE_LEADER_REQUIRED"
    );
  }
}

async function performDocumentAction(
  documentId: string,
  actor: DocumentActor,
  action: DocumentAction,
  options?: {
    reason?: string;
    administratorOverride?: boolean;
  }
) {
  const isOverride = options?.administratorOverride === true;
  const reason = options?.reason?.trim();

  if (isOverride && actor.role !== UserRole.SYSTEM_ADMINISTRATOR) {
    throw new AppError(
      "Only the System Administrator can use an administrative override.",
      403,
      "ADMINISTRATOR_OVERRIDE_REQUIRED"
    );
  }

  if (isOverride && !reason) {
    throw new AppError(
      "An explanation is required for an administrative override.",
      400,
      "OVERRIDE_REASON_REQUIRED"
    );
  }

  const expectedStatus =
    action === "PUBLISH"
      ? DocumentStatus.APPROVED
      : DocumentStatus.PENDING_APPROVAL;

  const nextStatus =
    action === "APPROVE"
      ? DocumentStatus.APPROVED
      : action === "REJECT"
        ? DocumentStatus.REJECTED
        : DocumentStatus.PUBLISHED;

  const actionNames = {
    APPROVE: "DOCUMENT_APPROVED",
    REJECT: "DOCUMENT_REJECTED",
    PUBLISH: "DOCUMENT_PUBLISHED",
  } as const;

  return prisma.$transaction(async (tx) => {
    const currentActor = await tx.user.findUnique({
      where: { id: actor.id },
      select: { id: true, role: true, status: true },
    });

    if (!currentActor || currentActor.status !== UserStatus.ACTIVE) {
      throw new AppError(
        "An active user account is required.",
        403,
        "ACTIVE_ACCOUNT_REQUIRED"
      );
    }

    if (currentActor.role !== actor.role) {
      throw new AppError(
        "Your account permissions have changed. Please sign in again.",
        403,
        "ACTOR_PERMISSION_CHANGED"
      );
    }

    const document = await tx.document.findUnique({
      where: { id: documentId },
      include: { currentVersion: true },
    });

    if (!document) {
      throw new AppError(
        "Document not found.",
        404,
        "DOCUMENT_NOT_FOUND"
      );
    }

    if (!isOverride) {
      if (action === "PUBLISH" && currentActor.id === document.uploaderId) {
        throw new AppError(
          "The document uploader cannot publish their own submission.",
          403,
          "SELF_PUBLICATION_FORBIDDEN"
        );
      }

      if (action !== "PUBLISH" && currentActor.id === document.uploaderId) {
        throw new AppError(
          "The document uploader cannot approve or reject their own submission.",
          403,
          "SELF_APPROVAL_FORBIDDEN"
        );
      }

      await assertScopeLeader(tx, actor.id, document);
    }

    if (document.status !== expectedStatus) {
      throw new AppError(
        action === "PUBLISH"
          ? "Only an approved document can be published."
          : "Only a document awaiting approval can be approved or rejected.",
        409,
        "INVALID_DOCUMENT_STATUS"
      );
    }

    if (
      !document.currentVersion ||
      document.currentVersion.status !== DocumentVersionStatus.ACTIVE
    ) {
      throw new AppError(
        "The document must have an active file version before this action.",
        400,
        "ACTIVE_DOCUMENT_VERSION_REQUIRED"
      );
    }

    const transition = await tx.document.updateMany({
      where: {
        id: document.id,
        status: expectedStatus,
        currentVersionId: document.currentVersionId,
      },
      data: {
        status: nextStatus,
        ...(action === "PUBLISH"
          ? { publishedAt: new Date(), archivedAt: null }
          : {}),
        ...(action === "REJECT" ? { publishedAt: null } : {}),
      },
    });

    if (transition.count !== 1) {
      throw new AppError(
        "This document has already been processed or changed. Refresh and try again.",
        409,
        "DOCUMENT_CONCURRENT_MODIFICATION"
      );
    }

    const updated = await tx.document.findUniqueOrThrow({
      where: { id: document.id },
      include: {
        currentVersion: true,
        uploader: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });
    await auditLogRepository.createInTransaction(tx, {
      actorId: actor.id,
      action: isOverride
        ? `${actionNames[action]}_ADMIN_OVERRIDE`
        : actionNames[action],
      entityType: "DOCUMENT",
      entityId: document.id,
      details: {
        previousStatus: document.status,
        newStatus: nextStatus,
        scope: document.scope,
        ...(action === "REJECT" ? { rejectionReason: reason } : {}),
        ...(isOverride ? { overrideReason: reason } : {}),
      },
    });

    return updated;
  });
}

export const documentService = {
  async getPendingApprovalCountForLeader(actorId: string) {
    const actor = await getActiveActor(actorId);
    if (actor.role !== UserRole.LEADERSHIP) {
      throw new AppError(
        "Leadership access is required for this activity summary.",
        403,
        "LEADERSHIP_ACCOUNT_REQUIRED"
      );
    }

    const now = new Date();
    const appointments = await prisma.leadershipAppointment.findMany({
      where: {
        userId: actorId,
        status: AppointmentStatus.ACTIVE,
        startsAt: { lte: now },
        termEndsAt: { gte: now },
      },
      select: {
        positionTitle: true,
        scope: true,
        departmentId: true,
        ministryId: true,
        docketId: true,
      },
    });

    const scopeFilters = appointments.flatMap((appointment) => {
      const candidates: Array<{
        scope: DocumentScope;
        departmentId: string | null;
        ministryId: string | null;
        docketId: string | null;
      }> = [
        {
          scope: DocumentScope.CHURCH,
          departmentId: null,
          ministryId: null,
          docketId: null,
        },
        {
          scope: DocumentScope.DEPARTMENT,
          departmentId: appointment.departmentId,
          ministryId: null,
          docketId: null,
        },
        {
          scope: DocumentScope.MINISTRY,
          departmentId: null,
          ministryId: appointment.ministryId,
          docketId: null,
        },
        {
          scope: DocumentScope.DOCKET,
          departmentId: null,
          ministryId: null,
          docketId: appointment.docketId,
        },
      ];

      return candidates
        .filter((documentScope) =>
          matchesAppointmentScope(appointment, documentScope)
        )
        .map((documentScope) => ({
          scope: documentScope.scope,
          departmentId: documentScope.departmentId,
          ministryId: documentScope.ministryId,
          docketId: documentScope.docketId,
        }));
    });

    if (scopeFilters.length === 0) return 0;

    return prisma.document.count({
      where: {
        status: DocumentStatus.PENDING_APPROVAL,
        uploaderId: { not: actorId },
        currentVersion: {
          is: { status: DocumentVersionStatus.ACTIVE },
        },
        OR: scopeFilters,
      },
    });
  },

  async createDocument(input: CreateDocumentInput, actorId: string) {
    const actor = await getActiveActor(actorId);

    validateScope(input);

    const title = input.title.trim();

    if (!title) {
      throw new AppError(
        "Document title cannot be empty.",
        400,
        "INVALID_DOCUMENT_TITLE"
      );
    }

    return documentRepository.create({
      title,
      description: input.description?.trim() || null,
      category: input.category?.trim() || null,
      scope: input.scope,
      visibility: DocumentVisibility.PRIVATE,
      status: DocumentStatus.DRAFT,
      uploaderId: actor.id,
      departmentId: input.departmentId ?? null,
      ministryId: input.ministryId ?? null,
      docketId: input.docketId ?? null,
    });
  },

  /**
   * The uploader submits their draft for the relevant leader's review.
   */
  async submitForApproval(documentId: string, actor: DocumentActor) {
    await getActiveActor(actor.id);

    const document = await assertCanManageDocument(documentId, actor);

    if (document.uploaderId !== actor.id) {
      throw new AppError(
        "Only the document uploader can submit this document.",
        403,
        "DOCUMENT_SUBMISSION_FORBIDDEN"
      );
    }

    if (
      document.status !== DocumentStatus.DRAFT &&
      document.status !== DocumentStatus.REJECTED
    ) {
      throw new AppError(
        "Only a draft or rejected document can be submitted.",
        409,
        "INVALID_DOCUMENT_STATUS"
      );
    }

    if (
      !document.currentVersion ||
      document.currentVersion.status !== DocumentVersionStatus.ACTIVE
    ) {
      throw new AppError(
        "Upload an active document version before submitting.",
        400,
        "ACTIVE_DOCUMENT_VERSION_REQUIRED"
      );
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.document.update({
        where: { id: documentId },
        data: { status: DocumentStatus.PENDING_APPROVAL },
      });

      await auditLogRepository.createInTransaction(tx, {
        actorId: actor.id,
        action: "DOCUMENT_SUBMITTED_FOR_APPROVAL",
        entityType: "DOCUMENT",
        entityId: documentId,
        details: {
          previousStatus: document.status,
          newStatus: DocumentStatus.PENDING_APPROVAL,
          scope: document.scope,
        },
      });

      return updated;
    });
  },

  async approveDocument(documentId: string, actor: DocumentActor) {
    return performDocumentAction(documentId, actor, "APPROVE");
  },

  async rejectDocument(
    documentId: string,
    actor: DocumentActor,
    reason: string
  ) {
    const rejectionReason = reason?.trim();

    if (!rejectionReason) {
      throw new AppError(
        "A rejection reason is required.",
        400,
        "REJECTION_REASON_REQUIRED"
      );
    }

    return performDocumentAction(
      documentId,
      actor,
      "REJECT",
      { reason: rejectionReason }
    );
  },

  async publishDocument(documentId: string, actor: DocumentActor) {
    return performDocumentAction(documentId, actor, "PUBLISH");
  },

  /**
   * Explicit System Administrator override operations.
   * Each requires a reason and records the override in the audit log.
   */
  async adminOverrideApproveDocument(
    documentId: string,
    actor: DocumentActor,
    reason: string
  ) {
    return performDocumentAction(documentId, actor, "APPROVE", {
      administratorOverride: true,
      reason,
    });
  },

  async adminOverrideRejectDocument(
    documentId: string,
    actor: DocumentActor,
    reason: string
  ) {
    return performDocumentAction(documentId, actor, "REJECT", {
      administratorOverride: true,
      reason,
    });
  },

  async adminOverridePublishDocument(
    documentId: string,
    actor: DocumentActor,
    reason: string
  ) {
    return performDocumentAction(documentId, actor, "PUBLISH", {
      administratorOverride: true,
      reason,
    });
  },

  async getPublicDocuments() {
    const documents = await documentRepository.findPublishedPublic();

    return documents.filter(
      (document) =>
        document.currentVersion?.status === DocumentVersionStatus.ACTIVE
    );
  },

  async getPublicDocument(documentId: string) {
    const document = await documentRepository.findById(documentId);

    if (
      !document ||
      document.visibility !== DocumentVisibility.PUBLIC ||
      document.status !== DocumentStatus.PUBLISHED ||
      document.currentVersion?.status !== DocumentVersionStatus.ACTIVE
    ) {
      throw new AppError(
        "Published document not found.",
        404,
        "PUBLIC_DOCUMENT_NOT_FOUND"
      );
    }

    return document;
  },

  async canAccessDocument(
    documentId: string,
    actor: DocumentActor,
    requiredLevel: DocumentAccessLevel = DocumentAccessLevel.VIEW
  ): Promise<boolean> {
    const document = await documentRepository.findById(documentId);

    if (!document) return false;

    const activeActor = await getActiveActor(actor.id);

    const hasActiveVersion =
      document.currentVersion?.status === DocumentVersionStatus.ACTIVE;

    if (!hasActiveVersion) {
      return false;
    }

    if (document.status === DocumentStatus.ARCHIVED) {
      return activeActor.role === UserRole.SYSTEM_ADMINISTRATOR &&
        requiredLevel === DocumentAccessLevel.VIEW;
    }

    if (activeActor.role === UserRole.SYSTEM_ADMINISTRATOR) {
      return true;
    }

    if (document.uploaderId === actor.id) {
      return true;
    }
    const isPublic =
      document.visibility === DocumentVisibility.PUBLIC &&
      document.status === DocumentStatus.PUBLISHED &&
      document.currentVersion?.status === DocumentVersionStatus.ACTIVE;

    if (
      isPublic &&
      (requiredLevel === DocumentAccessLevel.VIEW ||
        requiredLevel === DocumentAccessLevel.DOWNLOAD)
    ) {
      return true;
    }

    const grant = await documentRepository.findAccessGrant(
      documentId,
      actor.id
    );

    if (!grant) return false;

    if (grant.expiresAt && grant.expiresAt <= new Date()) {
      return false;
    }

    return accessRank[grant.accessLevel] >= accessRank[requiredLevel];
  },

  async createDownloadUrl(
    documentId: string,
    actor: DocumentActor
  ): Promise<string> {
    const canDownload = await this.canAccessDocument(
      documentId,
      actor,
      DocumentAccessLevel.DOWNLOAD
    );

    if (!canDownload) {
      throw new AppError(
        "You are not authorized to download this document.",
        403,
        "DOCUMENT_DOWNLOAD_FORBIDDEN"
      );
    }

    const document = await documentRepository.findById(documentId);

    if (
      !document ||
      !document.currentVersion ||
      document.currentVersion.status !== DocumentVersionStatus.ACTIVE
    ) {
      throw new AppError(
        "The active document version was not found.",
        404,
        "ACTIVE_DOCUMENT_VERSION_NOT_FOUND"
      );
    }

    return getStorageProvider().createDownloadUrl(
      document.currentVersion.storageKey,
      {
        documentId: document.id,
        versionId: document.currentVersion.id,
        downloadFileName: document.currentVersion.originalFileName,
      }
    );
  },

  async updateMetadata(
    documentId: string,
    actor: DocumentActor,
    input: {
      title?: string;
      description?: string | null;
      category?: string | null;
    }
  ) {
    await getActiveActor(actor.id);
    await assertCanManageDocument(documentId, actor);

    const data: {
      title?: string;
      description?: string | null;
      category?: string | null;
    } = {};

    if (input.title !== undefined) {
      const title = input.title.trim();

      if (!title) {
        throw new AppError(
          "Document title cannot be empty.",
          400,
          "INVALID_DOCUMENT_TITLE"
        );
      }

      data.title = title;
    }

    if (input.description !== undefined) {
      data.description = input.description?.trim() || null;
    }

    if (input.category !== undefined) {
      data.category = input.category?.trim() || null;
    }

    return documentRepository.update(documentId, data);
  },

  async archiveDocument(documentId: string, actor: DocumentActor) {
    await getActiveActor(actor.id);
    await assertCanManageDocument(documentId, actor);

    return prisma.$transaction(async (tx) => {
      const updated = await tx.document.update({
        where: { id: documentId },
        data: {
          status: DocumentStatus.ARCHIVED,
          archivedAt: new Date(),
        },
      });

      await auditLogRepository.createInTransaction(tx, {
        actorId: actor.id,
        action: "DOCUMENT_ARCHIVED",
        entityType: "DOCUMENT",
        entityId: documentId,
        details: { newStatus: DocumentStatus.ARCHIVED },
      });

      return updated;
    });
  },

  async grantAccess(
    documentId: string,
    actor: DocumentActor,
    input: {
      userId: string;
      accessLevel: DocumentAccessLevel;
      expiresAt?: Date | null;
    }
  ) {
    await getActiveActor(actor.id);
    await assertCanManageDocument(documentId, actor);

    const targetUser = await getActiveActor(input.userId);

    if (input.expiresAt && input.expiresAt <= new Date()) {
      throw new AppError(
        "Access grant expiry must be in the future.",
        400,
        "INVALID_ACCESS_EXPIRY"
      );
    }

    return documentRepository.createAccessGrant({
      documentId,
      userId: targetUser.id,
      accessLevel: input.accessLevel,
      expiresAt: input.expiresAt ?? null,
    });
  },
};
