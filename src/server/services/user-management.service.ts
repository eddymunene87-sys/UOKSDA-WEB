import "server-only";

import {
  UserRole,
  UserStatus,
  type Prisma,
} from "../../../generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { AppError } from "@/server/errors/app-error";
import { auditLogService } from "@/server/services/audit-log.service";
import { hashPassword } from "@/server/services/password.service";
import type {
  CreateLeadershipAccountInput,
  ListUsersQuery,
  UpdateUserProfileInput,
  UpdateUserStatusInput,
} from "@/server/validations/user-management.schema";

type RequestMetadata = {
  ipAddress?: string;
  userAgent?: string;
};

async function assertActiveAdministrator(
  tx: Prisma.TransactionClient,
  actorId: string
) {
  const actor = await tx.user.findUnique({
    where: { id: actorId },
    select: { role: true, status: true },
  });

  if (
    !actor ||
    actor.role !== UserRole.SYSTEM_ADMINISTRATOR ||
    actor.status !== UserStatus.ACTIVE
  ) {
    throw new AppError(
      "Active System Administrator access is required.",
      403,
      "SYSTEM_ADMINISTRATOR_REQUIRED"
    );
  }
}

async function assertAdministrator(actorId: string) {
  const actor = await prisma.user.findUnique({
    where: { id: actorId },
    select: { role: true, status: true },
  });

  if (
    !actor ||
    actor.role !== UserRole.SYSTEM_ADMINISTRATOR ||
    actor.status !== UserStatus.ACTIVE
  ) {
    throw new AppError(
      "Active System Administrator access is required.",
      403,
      "SYSTEM_ADMINISTRATOR_REQUIRED"
    );
  }
}

function safeUserSelect() {
  return {
    id: true,
    fullName: true,
    email: true,
    role: true,
    status: true,
    createdAt: true,
    updatedAt: true,
  } satisfies Prisma.UserSelect;
}

export const userManagementService = {
  async listUsers(actorId: string, query: ListUsersQuery) {
    await assertAdministrator(actorId);

    const where: Prisma.UserWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { fullName: { contains: query.search, mode: "insensitive" } },
              { email: { contains: query.search, mode: "insensitive" } },
            ],
          }
        : {}),
    };
    const skip = (query.page - 1) * query.pageSize;

    const [users, total] = await prisma.$transaction([
      prisma.user.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        skip,
        take: query.pageSize,
        select: safeUserSelect(),
      }),
      prisma.user.count({ where }),
    ]);

    return {
      users,
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        pageCount: Math.ceil(total / query.pageSize),
      },
    };
  },

  async getUser(actorId: string, userId: string) {
    await assertAdministrator(actorId);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...safeUserSelect(),
        appointments: {
          orderBy: { startsAt: "desc" },
          select: {
            id: true,
            positionTitle: true,
            scope: true,
            status: true,
            startsAt: true,
            termEndsAt: true,
            department: { select: { id: true, name: true } },
            ministry: { select: { id: true, name: true } },
            docket: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!user) {
      throw new AppError("User account not found.", 404, "USER_NOT_FOUND");
    }

    return user;
  },

  async createLeadershipAccount(
    actorId: string,
    input: CreateLeadershipAccountInput,
    metadata: RequestMetadata = {}
  ) {
    await assertAdministrator(actorId);
    const passwordHash = await hashPassword(input.password);
    const email = input.email.toLowerCase();

    return prisma.$transaction(async (tx) => {
      await assertActiveAdministrator(tx, actorId);

      const user = await tx.user.create({
        data: {
          fullName: input.fullName,
          email,
          passwordHash,
          role: UserRole.LEADERSHIP,
          status: UserStatus.ACTIVE,
        },
        select: safeUserSelect(),
      });

      await auditLogService.recordActivityInTransaction(tx, {
        actorId,
        action: "USER_ACCOUNT_CREATED",
        entityType: "USER",
        entityId: user.id,
        details: {
          role: user.role,
          status: user.status,
        },
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      });

      return user;
    });
  },

  async updateUserProfile(
    actorId: string,
    userId: string,
    input: UpdateUserProfileInput,
    metadata: RequestMetadata = {}
  ) {
    return prisma.$transaction(async (tx) => {
      await assertActiveAdministrator(tx, actorId);

      const target = await tx.user.findUnique({
        where: { id: userId },
        select: { id: true },
      });

      if (!target) {
        throw new AppError("User account not found.", 404, "USER_NOT_FOUND");
      }

      const data = {
        ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
        ...(input.email !== undefined
          ? { email: input.email.toLowerCase() }
          : {}),
      };

      const user = await tx.user.update({
        where: { id: userId },
        data,
        select: safeUserSelect(),
      });

      await auditLogService.recordActivityInTransaction(tx, {
        actorId,
        action: "USER_PROFILE_UPDATED",
        entityType: "USER",
        entityId: user.id,
        details: { changedFields: Object.keys(data) },
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      });

      return user;
    });
  },

  async updateUserStatus(
    actorId: string,
    userId: string,
    input: UpdateUserStatusInput,
    metadata: RequestMetadata = {}
  ) {
    return prisma.$transaction(async (tx) => {
      await assertActiveAdministrator(tx, actorId);

      const target = await tx.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true, status: true },
      });

      if (!target) {
        throw new AppError("User account not found.", 404, "USER_NOT_FOUND");
      }

      if (
        target.id === actorId ||
        target.role === UserRole.SYSTEM_ADMINISTRATOR
      ) {
        throw new AppError(
          "The System Administrator account cannot be suspended or disabled through user management.",
          403,
          "ADMINISTRATOR_ACCOUNT_PROTECTED"
        );
      }

      if (
        target.status === UserStatus.DISABLED &&
        input.status !== UserStatus.DISABLED
      ) {
        throw new AppError(
          "A disabled account cannot be reactivated.",
          409,
          "DISABLED_ACCOUNT_IS_TERMINAL"
        );
      }

      if (target.status === input.status) {
        throw new AppError(
          "The account already has the requested status.",
          409,
          "USER_STATUS_UNCHANGED"
        );
      }

      const now = new Date();
      const update = await tx.user.updateMany({
        where: {
          id: target.id,
          status: target.status,
          role: UserRole.LEADERSHIP,
        },
        data: { status: input.status },
      });

      if (update.count !== 1) {
        throw new AppError(
          "The account changed before this update could be applied. Refresh and retry.",
          409,
          "USER_STATUS_CONFLICT"
        );
      }

      let revokedSessionCount = 0;
      if (input.status !== UserStatus.ACTIVE) {
        const revoked = await tx.session.updateMany({
          where: {
            userId: target.id,
            revokedAt: null,
          },
          data: {
            revokedAt: now,
            revocationReason:
              input.status === UserStatus.SUSPENDED
                ? "USER_SUSPENDED"
                : "USER_DISABLED",
          },
        });
        revokedSessionCount = revoked.count;
      }

      const action =
        input.status === UserStatus.ACTIVE
          ? "USER_ACCOUNT_REACTIVATED"
          : input.status === UserStatus.SUSPENDED
            ? "USER_ACCOUNT_SUSPENDED"
            : "USER_ACCOUNT_DISABLED";

      const user = await tx.user.findUniqueOrThrow({
        where: { id: target.id },
        select: safeUserSelect(),
      });

      await auditLogService.recordActivityInTransaction(tx, {
        actorId,
        action,
        entityType: "USER",
        entityId: user.id,
        details: {
          previousStatus: target.status,
          newStatus: user.status,
          revokedSessionCount,
        },
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      });

      return user;
    });
  },
};
