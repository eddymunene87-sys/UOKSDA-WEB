
import "server-only";

import {
  createHash,
  randomBytes,
} from "node:crypto";

import { prisma } from "@/lib/db/prisma";
import { userRepository } from "@/server/repositories/user.repository";
import { hashPassword } from "@/server/services/password.service";
import { emailService } from "@/server/services/email.service";
import { sessionService } from "@/server/services/session.service";
import { auditLogService } from "@/server/services/audit-log.service";

const TOKEN_LIFETIME_MS = 30 * 60 * 1000;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function getAppUrl() {
  const value = process.env.APP_URL;

  if (!value) {
    throw new Error("APP_URL is not configured.");
  }

  const url = new URL(value);

  if (
    process.env.NODE_ENV === "production" &&
    url.protocol !== "https:"
  ) {
    throw new Error("Production APP_URL must use HTTPS.");
  }

  return url.origin;
}

export const passwordResetService = {
  async requestReset(email: string) {
    const normalizedEmail = email.toLowerCase().trim();
    const user = await userRepository.findByEmail(normalizedEmail);

    if (!user || user.status !== "ACTIVE") {
      return;
    }

    // Validate application URL before creating a database token.
    const resetUrl = new URL(
      "/portal/reset-password",
      getAppUrl()
    );

    const token = randomBytes(32).toString("hex");
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + TOKEN_LIFETIME_MS);

    resetUrl.searchParams.set("token", token);

    await prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.deleteMany({
        where: {
          userId: user.id,
          usedAt: null,
        },
      });

      await tx.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });
    });

    try {
      await emailService.sendPasswordResetEmail(
        user.email,
        user.fullName,
        resetUrl.toString()
      );
    } catch (error) {
      await prisma.passwordResetToken.deleteMany({
        where: {
          tokenHash,
          usedAt: null,
        },
      });

      console.error("Password reset email delivery failed:", error);
      throw new Error("Password reset delivery failed.");
    }

    // A logging failure must not invalidate an email already delivered.
    try {
      await auditLogService.recordActivity({
        actorId: user.id,
        action: "PASSWORD_RESET_REQUESTED",
        entityType: "AUTHENTICATION",
        details: {
          method: "EMAIL",
        },
      });
    } catch (error) {
      console.error("Password reset request audit failed:", error);
    }
  },

  async completeReset(token: string, newPassword: string) {
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      throw new Error("Invalid or expired reset link.");
    }

    if (
      typeof newPassword !== "string" ||
      newPassword.length < 12 ||
      newPassword.length > 256
    ) {
      throw new Error("Password must contain 12-256 characters.");
    }

    const tokenHash = hashToken(token);
    const passwordHash = await hashPassword(newPassword);
    const now = new Date();

    const resetRecord = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { userId: true },
    });

    if (!resetRecord) {
      throw new Error("Invalid or expired reset link.");
    }

    const userId = resetRecord.userId;

    await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { status: true },
      });

      if (!user || user.status !== "ACTIVE") {
        throw new Error("Invalid or expired reset link.");
      }

      const consumed = await tx.passwordResetToken.updateMany({
        where: {
          tokenHash,
          userId,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: {
          usedAt: now,
        },
      });

      if (consumed.count !== 1) {
        throw new Error("Invalid or expired reset link.");
      }

      await tx.user.update({
        where: { id: userId },
        data: { passwordHash },
      });

      await auditLogService.recordActivityInTransaction(tx, {
        actorId: userId,
        action: "PASSWORD_RESET_COMPLETED",
        entityType: "AUTHENTICATION",
        details: {
          method: "EMAIL",
        },
      });
    });

    await sessionService.revokeAllSessionsForUser(
      userId,
      "PASSWORD_RESET"
    );

    return true;
  },
};
