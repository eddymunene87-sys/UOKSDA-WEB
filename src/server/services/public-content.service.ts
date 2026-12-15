import "server-only";

import {
  PublicContentStatus,
  PublicContentType,
  UserRole,
  UserStatus,
  type Prisma,
} from "../../../generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { AppError } from "@/server/errors/app-error";
import { auditLogService } from "@/server/services/audit-log.service";
import { authorizePortalAccess } from "@/server/services/authorization.service";
import type {
  ReviewPublicContentInput,
  SubmitPublicContentInput,
} from "@/server/validations/public-content.schema";

type RequestMetadata = {
  ipAddress?: string;
  userAgent?: string;
};

const portalContentSelect = {
  id: true,
  type: true,
  status: true,
  title: true,
  summary: true,
  body: true,
  eventStartsAt: true,
  eventEndsAt: true,
  eventLocation: true,
  submittedAt: true,
  reviewedAt: true,
  reviewNote: true,
  publishedAt: true,
  submitter: {
    select: {
      id: true,
      fullName: true,
    },
  },
  reviewer: {
    select: {
      id: true,
      fullName: true,
    },
  },
} satisfies Prisma.PublicContentSelect;

async function getPortalPermissions(actorId: string) {
  const [actor, authorization] = await Promise.all([
    prisma.user.findUnique({
      where: { id: actorId },
      select: { id: true, role: true, status: true },
    }),
    authorizePortalAccess(actorId),
  ]);

  if (!actor || actor.status !== UserStatus.ACTIVE) {
    throw new AppError(
      "An active portal account is required.",
      403,
      "ACTIVE_PORTAL_ACCOUNT_REQUIRED"
    );
  }

  const hasActiveAppointment =
    actor.role === UserRole.SYSTEM_ADMINISTRATOR ||
    authorization.appointments.length > 0;

  if (
    !authorization.allowed ||
    authorization.transitionOnly ||
    !hasActiveAppointment
  ) {
    throw new AppError(
      "An active leadership appointment is required for public content.",
      403,
      "PUBLIC_CONTENT_PORTAL_ACCESS_REQUIRED"
    );
  }

  const canReview =
    actor.role === UserRole.SYSTEM_ADMINISTRATOR ||
    authorization.appointments.some(
      (appointment) =>
        appointment.scope === "CHURCH" &&
        appointment.positionTitle.trim().toLowerCase() === "first elder"
    );

  return {
    actor,
    canReview,
  };
}

async function assertActorUnchanged(
  tx: Prisma.TransactionClient,
  actorId: string,
  expectedRole: UserRole
) {
  const actor = await tx.user.findUnique({
    where: { id: actorId },
    select: { role: true, status: true },
  });

  if (!actor || actor.status !== UserStatus.ACTIVE) {
    throw new AppError(
      "An active portal account is required.",
      403,
      "ACTIVE_PORTAL_ACCOUNT_REQUIRED"
    );
  }

  if (actor.role !== expectedRole) {
    throw new AppError(
      "Your account permissions have changed. Please sign in again.",
      403,
      "ACTOR_PERMISSION_CHANGED"
    );
  }
}

export const publicContentService = {
  async getPortalOverview(actorId: string) {
    const { canReview } = await getPortalPermissions(actorId);
    const now = new Date();
    const publishedWhere: Prisma.PublicContentWhereInput = {
      status: PublicContentStatus.PUBLISHED,
      publishedAt: { lte: now },
    };
    const upcomingEventsWhere: Prisma.PublicContentWhereInput = {
      ...publishedWhere,
      type: PublicContentType.EVENT,
      OR: [
        { eventEndsAt: { gte: now } },
        { eventEndsAt: null, eventStartsAt: { gte: now } },
      ],
    };

    const [
      publishedNewsAndAnnouncements,
      upcomingEvents,
      pendingApprovalCount,
      recentPublished,
    ] = await Promise.all([
      prisma.publicContent.count({
        where: {
          ...publishedWhere,
          type: {
            in: [PublicContentType.NEWS, PublicContentType.ANNOUNCEMENT],
          },
        },
      }),
      prisma.publicContent.count({ where: upcomingEventsWhere }),
      canReview
        ? prisma.publicContent.count({
            where: {
              status: PublicContentStatus.PENDING_APPROVAL,
              submitterId: { not: actorId },
            },
          })
        : Promise.resolve(null),
      prisma.publicContent.findMany({
        where: {
          ...publishedWhere,
          type: {
            in: [
              PublicContentType.NEWS,
              PublicContentType.ANNOUNCEMENT,
              PublicContentType.EVENT,
            ],
          },
        },
        orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
        take: 6,
        select: {
          id: true,
          type: true,
          title: true,
          summary: true,
          eventStartsAt: true,
          eventLocation: true,
          publishedAt: true,
          reviewer: {
            select: {
              fullName: true,
            },
          },
        },
      }),
    ]);

    return {
      publishedNewsAndAnnouncements,
      upcomingEvents,
      pendingApprovalCount,
      canReview,
      recentPublished,
    };
  },

  async listPortalSubmissions(actorId: string) {
    const { canReview } = await getPortalPermissions(actorId);
    const [ownSubmissions, pendingSubmissions] = await Promise.all([
      prisma.publicContent.findMany({
        where: { submitterId: actorId },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        take: 30,
        select: portalContentSelect,
      }),
      canReview
        ? prisma.publicContent.findMany({
            where: {
              status: PublicContentStatus.PENDING_APPROVAL,
              submitterId: { not: actorId },
            },
            orderBy: [{ submittedAt: "asc" }, { id: "asc" }],
            take: 50,
            select: portalContentSelect,
          })
        : Promise.resolve([]),
    ]);

    return {
      canReview,
      ownSubmissions,
      pendingSubmissions,
    };
  },

  async submitForApproval(
    actorId: string,
    input: SubmitPublicContentInput,
    metadata: RequestMetadata = {}
  ) {
    const { actor } = await getPortalPermissions(actorId);
    const eventStartsAt = input.eventStartsAt
      ? new Date(input.eventStartsAt)
      : null;
    const eventEndsAt = input.eventEndsAt
      ? new Date(input.eventEndsAt)
      : null;

    return prisma.$transaction(async (tx) => {
      await assertActorUnchanged(tx, actorId, actor.role);
      await getPortalPermissions(actorId);

      const content = await tx.publicContent.create({
        data: {
          type: input.type,
          status: PublicContentStatus.PENDING_APPROVAL,
          title: input.title,
          summary: input.summary,
          body: input.body,
          eventStartsAt,
          eventEndsAt,
          eventLocation: input.eventLocation ?? null,
          submitterId: actorId,
        },
        select: portalContentSelect,
      });

      await auditLogService.recordActivityInTransaction(tx, {
        actorId,
        action: "PUBLIC_CONTENT_SUBMITTED",
        entityType: "PUBLIC_CONTENT",
        entityId: content.id,
        details: {
          type: content.type,
          title: content.title,
          status: content.status,
        },
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      });

      return content;
    });
  },

  async review(
    actorId: string,
    contentId: string,
    input: ReviewPublicContentInput,
    metadata: RequestMetadata = {}
  ) {
    const { actor, canReview } = await getPortalPermissions(actorId);

    if (!canReview) {
      throw new AppError(
        "Only the System Administrator or active First Elder can review public content.",
        403,
        "PUBLIC_CONTENT_REVIEW_FORBIDDEN"
      );
    }

    return prisma.$transaction(async (tx) => {
      await assertActorUnchanged(tx, actorId, actor.role);
      const currentPermissions = await getPortalPermissions(actorId);

      if (!currentPermissions.canReview) {
        throw new AppError(
          "Only the System Administrator or active First Elder can review public content.",
          403,
          "PUBLIC_CONTENT_REVIEW_FORBIDDEN"
        );
      }

      const content = await tx.publicContent.findUnique({
        where: { id: contentId },
        select: {
          id: true,
          title: true,
          type: true,
          status: true,
          submitterId: true,
        },
      });

      if (!content) {
        throw new AppError(
          "Public content submission not found.",
          404,
          "PUBLIC_CONTENT_NOT_FOUND"
        );
      }

      if (
        input.action !== "ARCHIVE" &&
        content.submitterId === actorId
      ) {
        throw new AppError(
          "You cannot approve or reject your own submission.",
          403,
          "SELF_APPROVAL_FORBIDDEN"
        );
      }

      const expectedStatus =
        input.action === "ARCHIVE"
          ? PublicContentStatus.PUBLISHED
          : PublicContentStatus.PENDING_APPROVAL;
      const nextStatus =
        input.action === "PUBLISH"
          ? PublicContentStatus.PUBLISHED
          : input.action === "REJECT"
            ? PublicContentStatus.REJECTED
            : PublicContentStatus.ARCHIVED;
      const now = new Date();
      const data: Prisma.PublicContentUncheckedUpdateManyInput =
        input.action === "ARCHIVE"
          ? {
              status: nextStatus,
              archivedAt: now,
            }
          : {
              status: nextStatus,
              reviewerId: actorId,
              reviewedAt: now,
              reviewNote:
                input.action === "REJECT" ? input.reason : null,
              publishedAt:
                input.action === "PUBLISH" ? now : null,
            };
      const updated = await tx.publicContent.updateMany({
        where: {
          id: content.id,
          status: expectedStatus,
        },
        data,
      });

      if (updated.count !== 1) {
        throw new AppError(
          "This submission has already changed status.",
          409,
          "PUBLIC_CONTENT_STATUS_CONFLICT"
        );
      }

      const action =
        input.action === "PUBLISH"
          ? "PUBLIC_CONTENT_PUBLISHED"
          : input.action === "REJECT"
            ? "PUBLIC_CONTENT_REJECTED"
            : "PUBLIC_CONTENT_ARCHIVED";
      await auditLogService.recordActivityInTransaction(tx, {
        actorId,
        action,
        entityType: "PUBLIC_CONTENT",
        entityId: content.id,
        details: {
          type: content.type,
          title: content.title,
          previousStatus: content.status,
          newStatus: nextStatus,
          ...(input.action === "REJECT"
            ? { reason: input.reason }
            : {}),
        },
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      });

      return tx.publicContent.findUniqueOrThrow({
        where: { id: content.id },
        select: portalContentSelect,
      });
    });
  },

  async getPublishedPublicContent(
    types: PublicContentType[],
    options: { upcomingEventsOnly?: boolean } = {}
  ) {
    const now = new Date();
    const where: Prisma.PublicContentWhereInput = {
      type: { in: types },
      status: PublicContentStatus.PUBLISHED,
      publishedAt: { lte: now },
      ...(options.upcomingEventsOnly
        ? {
            OR: [
              { eventEndsAt: { gte: now } },
              { eventEndsAt: null, eventStartsAt: { gte: now } },
            ],
          }
        : {}),
    };

    return prisma.publicContent.findMany({
      where,
      orderBy: [
        options.upcomingEventsOnly
          ? { eventStartsAt: "asc" }
          : { publishedAt: "desc" },
        { id: "asc" },
      ],
      take: 30,
      select: {
        id: true,
        type: true,
        title: true,
        summary: true,
        body: true,
        eventStartsAt: true,
        eventEndsAt: true,
        eventLocation: true,
        publishedAt: true,
      },
    });
  },
};
