
import "server-only";

import { prisma } from "@/lib/db/prisma";

export const sessionRepository = {
  /**
   * Create a new session.
   * Only the hashed session token is stored in the database.
   */
  create(data: {
    tokenHash: string;
    userId: string;
    expiresAt: Date;
    ipAddress?: string | null;
    userAgent?: string | null;
  }) {
    return prisma.session.create({
      data: {
        tokenHash: data.tokenHash,
        userId: data.userId,
        expiresAt: data.expiresAt,
        ipAddress: data.ipAddress ?? null,
        userAgent: data.userAgent ?? null,
      },
    });
  },

  /**
   * Find a session using its hashed token.
   * Includes safe user information needed for session validation.
   */
  findByTokenHash(tokenHash: string) {
    return prisma.session.findUnique({
      where: {
        tokenHash,
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
            status: true,
          },
        },
      },
    });
  },

  /**
   * Retrieve all currently active sessions for a user.
   * Does not expose token hashes.
   */
  findActiveByUserId(userId: string, now: Date = new Date()) {
    return prisma.session.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: {
          gt: now,
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        lastSeenAt: true,
        ipAddress: true,
        userAgent: true,
        createdAt: true,
      },
    });
  },

  /**
   * Update the last activity timestamp of a session.
   */
  updateLastSeenAt(id: string, lastSeenAt: Date = new Date()) {
    return prisma.session.update({
      where: {
        id,
      },
      data: {
        lastSeenAt,
      },
    });
  },

  /**
   * Revoke a specific session.
   * An already revoked session is left unchanged.
   */
  async revokeById(
    id: string,
    reason: string,
    revokedAt: Date = new Date()
  ) {
    const result = await prisma.session.updateMany({
      where: {
        id,
        revokedAt: null,
      },
      data: {
        revokedAt,
        revocationReason: reason,
      },
    });

    return result.count;
  },

  /**
   * Revoke every session belonging to a user.
   * Useful for logout-all-devices and security actions.
   */
  async revokeAllForUser(
    userId: string,
    reason: string,
    revokedAt: Date = new Date()
  ) {
    const result = await prisma.session.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt,
        revocationReason: reason,
      },
    });

    return result.count;
  },
};
