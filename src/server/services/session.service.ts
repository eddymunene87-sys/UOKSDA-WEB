
import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { prisma } from "@/lib/db/prisma";
import { sessionRepository } from "@/server/repositories/session.repository";
import { AppError } from "@/server/errors/app-error";

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const LAST_SEEN_UPDATE_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Hash a raw session token before database storage or lookup.
 */
function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export const sessionService = {
  /**
   * Create a secure session for an active user.
   *
   * The raw token is returned once to the caller.
   * Only its SHA-256 hash is stored in the database.
   */
  async createSession(
    userId: string,
    metadata: {
      ipAddress?: string | null;
      userAgent?: string | null;
    } = {},
    options: { expectedPasswordHash?: string } = {}
  ) {
    const token = randomBytes(32).toString("hex");
    const tokenHash = hashToken(token);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);

    const session = await prisma.$transaction(async (tx) => {
      const users = await tx.$queryRaw<
        Array<{ id: string; passwordHash: string; status: string }>
      >`
        SELECT "id", "passwordHash", "status"
        FROM "User"
        WHERE "id" = ${userId}
        FOR UPDATE
      `;
      const user = users[0];

      if (!user) {
        throw new AppError("User not found.", 404, "USER_NOT_FOUND");
      }

      if (user.status !== "ACTIVE") {
        throw new AppError(
          "This user account is not active.",
          403,
          "USER_NOT_ACTIVE"
        );
      }

      if (
        options.expectedPasswordHash !== undefined &&
        user.passwordHash !== options.expectedPasswordHash
      ) {
        throw new AppError(
          "The account password changed during sign-in. Please try again.",
          401,
          "CREDENTIALS_CHANGED_DURING_LOGIN"
        );
      }

      return tx.session.create({
        data: {
          tokenHash,
          userId,
          expiresAt,
          ipAddress: metadata.ipAddress ?? null,
          userAgent: metadata.userAgent ?? null,
        },
      });
    });

    return {
      token,
      session: {
        id: session.id,
        userId: session.userId,
        expiresAt: session.expiresAt,
        createdAt: session.createdAt,
      },
    };
  },

  /**
   * Validate a raw session token.
   *
   * Returns safe session and user information when valid.
   * Returns null when invalid, expired, revoked, or associated
   * with an inactive account.
   */
  async validateSession(token: string) {
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return null;
    }

    const tokenHash = hashToken(token);
    const session = await sessionRepository.findByTokenHash(tokenHash);

    if (!session) {
      return null;
    }

    const now = new Date();

    if (session.revokedAt) {
      return null;
    }

    if (session.expiresAt <= now) {
      await sessionRepository.revokeById(
        session.id,
        "EXPIRED",
        now
      );

      return null;
    }

    if (session.user.status !== "ACTIVE") {
      await sessionRepository.revokeById(
        session.id,
        "USER_INACTIVE",
        now
      );

      return null;
    }

    const lastSeen = session.lastSeenAt?.getTime() ?? 0;

    if (now.getTime() - lastSeen >= LAST_SEEN_UPDATE_INTERVAL_MS) {
      await sessionRepository.updateLastSeenAt(session.id, now);
    }

    return {
      id: session.id,
      user: session.user,
      expiresAt: session.expiresAt,
    };
  },

  /**
   * Revoke one session.
   */
  revokeSession(id: string, reason = "USER_LOGOUT") {
    return sessionRepository.revokeById(id, reason);
  },

  /**
   * Revoke all active sessions belonging to a user.
   */
  revokeAllSessionsForUser(
    userId: string,
    reason = "USER_LOGOUT_ALL"
  ) {
    return sessionRepository.revokeAllForUser(userId, reason);
  },
};
