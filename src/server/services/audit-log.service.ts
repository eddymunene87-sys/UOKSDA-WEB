
import "server-only";

import { auditLogRepository } from "@/server/repositories/audit-log.repository";
import type { Prisma } from "../../../generated/prisma/client";

type CreateAuditLogInput = {
  actorId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  details: Prisma.InputJsonValue;
  ipAddress?: string;
  userAgent?: string;
};

export const auditLogService = {
  /**
   * Record an application activity.
   */
  async recordActivity(input: CreateAuditLogInput) {
    if (!input.action?.trim()) {
      throw new Error("An audit action is required.");
    }

    if (!input.entityType?.trim()) {
      throw new Error("An audit entity type is required.");
    }

    return auditLogRepository.create({
      ...input,
      action: input.action.trim(),
      entityType: input.entityType.trim(),
    });
  },

  /**
   * Retrieve recent audit activity.
   */
  async getRecentActivity(limit = 50) {
    if (!Number.isInteger(limit) || limit < 1) {
      throw new Error("The audit log limit must be a positive integer.");
    }

    return auditLogRepository.findRecent(limit);
  },

  /**
   * Retrieve activity relating to an entity.
   */
  async getEntityActivity(entityType: string, entityId: string) {
    if (!entityType?.trim() || !entityId?.trim()) {
      throw new Error("A valid entity type and ID are required.");
    }

    return auditLogRepository.findByEntity(entityType, entityId);
  },

  /**
   * Retrieve activity performed by a user.
   */
  async getUserActivity(actorId: string) {
    if (!actorId?.trim()) {
      throw new Error("A valid actor ID is required.");
    }

    return auditLogRepository.findByActor(actorId);
  },
};
