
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

function validateAuditInput(input: CreateAuditLogInput): void {
  if (!input.action?.trim()) {
    throw new Error("An audit action is required.");
  }

  if (!input.entityType?.trim()) {
    throw new Error("An audit entity type is required.");
  }
}

function normalizeAuditInput(input: CreateAuditLogInput) {
  return {
    ...input,
    action: input.action.trim(),
    entityType: input.entityType.trim(),
  };
}

export const auditLogService = {
  /**
   * Record an audit event using the main Prisma client.
   */
  async recordActivity(input: CreateAuditLogInput) {
    validateAuditInput(input);

    return auditLogRepository.create(
      normalizeAuditInput(input)
    );
  },

  /**
   * Record an audit event inside an existing database transaction.
   */
  async recordActivityInTransaction(
    tx: Prisma.TransactionClient,
    input: CreateAuditLogInput
  ) {
    validateAuditInput(input);

    return auditLogRepository.createInTransaction(
      tx,
      normalizeAuditInput(input)
    );
  },

  async getRecentActivity(limit = 50) {
    if (!Number.isInteger(limit) || limit < 1) {
      throw new Error(
        "The audit log limit must be a positive integer."
      );
    }

    return auditLogRepository.findRecent(limit);
  },

  async getEntityActivity(
    entityType: string,
    entityId: string
  ) {
    if (!entityType?.trim() || !entityId?.trim()) {
      throw new Error(
        "A valid entity type and ID are required."
      );
    }

    return auditLogRepository.findByEntity(
      entityType.trim(),
      entityId.trim()
    );
  },

  async getUserActivity(actorId: string) {
    if (!actorId?.trim()) {
      throw new Error("A valid actor ID is required.");
    }

    return auditLogRepository.findByActor(actorId.trim());
  },
};
