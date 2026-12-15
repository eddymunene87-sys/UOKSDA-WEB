import "server-only";

import { UserStatus } from "../../../generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { AppError } from "@/server/errors/app-error";
import { auditLogService } from "@/server/services/audit-log.service";
import {
  hashPassword,
  verifyPassword,
} from "@/server/services/password.service";
import type {
  changePasswordSchema,
  updatePersonalProfileSchema,
} from "@/server/validations/user-management.schema";
import type { z } from "zod";

type ProfileInput = z.infer<typeof updatePersonalProfileSchema>;
type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

type RequestMetadata = {
  ipAddress?: string;
  userAgent?: string;
};

async function assertActiveUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { status: true },
  });

  if (!user || user.status !== UserStatus.ACTIVE) {
    throw new AppError(
      "An active account is required.",
      403,
      "ACTIVE_ACCOUNT_REQUIRED"
    );
  }
}

export const personalAccountService = {
  async updateProfile(
    userId: string,
    input: ProfileInput,
    metadata: RequestMetadata = {}
  ) {
    return prisma.$transaction(async (tx) => {
      const current = await tx.user.findUnique({
        where: { id: userId },
        select: { status: true },
      });

      if (!current || current.status !== UserStatus.ACTIVE) {
        throw new AppError(
          "An active account is required.",
          403,
          "ACTIVE_ACCOUNT_REQUIRED"
        );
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
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          status: true,
          updatedAt: true,
        },
      });

      await auditLogService.recordActivityInTransaction(tx, {
        actorId: userId,
        action: "USER_OWN_PROFILE_UPDATED",
        entityType: "USER",
        entityId: userId,
        details: { changedFields: Object.keys(data) },
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      });

      return user;
    });
  },

  async changePassword(
    userId: string,
    currentSessionId: string,
    input: ChangePasswordInput,
    metadata: RequestMetadata = {}
  ) {
    await assertActiveUser(userId);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });

    if (!user || !(await verifyPassword(input.currentPassword, user.passwordHash))) {
      throw new AppError(
        "The current password is incorrect.",
        403,
        "CURRENT_PASSWORD_INVALID"
      );
    }

    if (await verifyPassword(input.newPassword, user.passwordHash)) {
      throw new AppError(
        "Choose a password different from your current password.",
        400,
        "PASSWORD_UNCHANGED"
      );
    }

    const passwordHash = await hashPassword(input.newPassword);
    const now = new Date();

    return prisma.$transaction(async (tx) => {
      const currentSession = await tx.session.findFirst({
        where: {
          id: currentSessionId,
          userId,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        select: { id: true },
      });

      if (!currentSession) {
        throw new AppError(
          "Your session is no longer active. Sign in again.",
          401,
          "SESSION_NOT_ACTIVE"
        );
      }

      const changed = await tx.user.updateMany({
        where: {
          id: userId,
          status: UserStatus.ACTIVE,
          passwordHash: user.passwordHash,
        },
        data: { passwordHash },
      });

      if (changed.count !== 1) {
        throw new AppError(
          "Your account changed before the password update completed. Sign in and retry.",
          409,
          "PASSWORD_CHANGE_CONFLICT"
        );
      }

      const revoked = await tx.session.updateMany({
        where: {
          userId,
          id: { not: currentSessionId },
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: {
          revokedAt: now,
          revocationReason: "PASSWORD_CHANGED",
        },
      });

      await auditLogService.recordActivityInTransaction(tx, {
        actorId: userId,
        action: "PASSWORD_CHANGED",
        entityType: "AUTHENTICATION",
        entityId: currentSessionId,
        details: { otherSessionsRevoked: revoked.count },
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      });

      return { otherSessionsRevoked: revoked.count };
    });
  },
};
