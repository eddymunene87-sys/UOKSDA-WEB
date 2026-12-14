
import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { userRepository } from "@/server/repositories/user.repository";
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
    } = {}
  ) {
    const user = await userRepository.findById(userId);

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

    const token = randomBytes(32).toString("hex");
    const tokenHash = hashToken(token);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);

    const session = await sessionRepository.create({
      tokenHash,
      userId,
      expiresAt,
      ipAddress: metadata.ipAddress,
      userAgent: metadata.userAgent,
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
