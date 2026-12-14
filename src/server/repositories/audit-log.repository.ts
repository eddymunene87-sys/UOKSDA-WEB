
import "server-only";

import { prisma } from "@/lib/db/prisma";
import type {
  Prisma,
} from "../../../generated/prisma/client";

export const auditLogRepository = {
  /**
   * Create an audit log entry using the main Prisma client.
   */
  create(data: {
    actorId?: string;
    action: string;
    entityType: string;
    entityId?: string;
    details: Prisma.InputJsonValue;
    ipAddress?: string;
    userAgent?: string;
  }) {
    return prisma.auditLog.create({
      data,
    });
  },

  /**
   * Create an audit log entry within an existing transaction.
   */
  createInTransaction(
    tx: Prisma.TransactionClient,
    data: {
      actorId?: string;
      action: string;
      entityType: string;
      entityId?: string;
      details: Prisma.InputJsonValue;
      ipAddress?: string;
      userAgent?: string;
    }
  ) {
    return tx.auditLog.create({
      data,
    });
  },

  /**
   * Retrieve the most recent audit entries.
   */
  findRecent(limit = 50) {
    return prisma.auditLog.findMany({
      take: Math.min(Math.max(limit, 1), 100),
      orderBy: {
        createdAt: "desc",
      },
      include: {
        actor: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
    });
  },

  /**
   * Retrieve audit entries for a particular entity.
   */
  findByEntity(entityType: string, entityId: string) {
    return prisma.auditLog.findMany({
      where: {
        entityType,
        entityId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  },

  /**
   * Retrieve audit entries created by a particular user.
   */
  findByActor(actorId: string) {
    return prisma.auditLog.findMany({
      where: {
        actorId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  },
};
