import "server-only";

import { prisma } from "@/lib/db/prisma";
import {
  getNairobiDateParts,
  getNairobiGracePeriodEnd,
  nairobiDateAt,
} from "@/lib/dates/nairobi-date";

type CreateChurchRegimeInput = {
  name: string;
  startsAt: Date;
  endsAt: Date;
  createdById: string;
};

function normalizeNairobiDate(date: Date, endOfDay = false): Date {
  const { year, month, day } = getNairobiDateParts(date);
  return nairobiDateAt(year, month, day, endOfDay);
}

function getInitialRegimeStatus(
  startsAt: Date,
  endsAt: Date,
  gracePeriodEndsAt: Date,
  now: Date
): "PLANNED" | "ACTIVE" | "GRACE_PERIOD" | "TRANSITION_ELIGIBLE" {
  if (now < startsAt) return "PLANNED";
  if (now <= endsAt) return "ACTIVE";
  if (now <= gracePeriodEndsAt) return "GRACE_PERIOD";
  return "TRANSITION_ELIGIBLE";
}

export async function createChurchRegime(
  input: CreateChurchRegimeInput
) {
  const startsAt = normalizeNairobiDate(input.startsAt);
  const endsAt = normalizeNairobiDate(input.endsAt, true);

  if (startsAt >= endsAt) {
    throw new Error("The regime start date must be before its end date.");
  }

  const gracePeriodEndsAt = getNairobiGracePeriodEnd(endsAt);
  const now = new Date();

  const status = getInitialRegimeStatus(
    startsAt,
    endsAt,
    gracePeriodEndsAt,
    now
  );

  return prisma.$transaction(async (tx) => {
    const regime = await tx.churchRegime.create({
      data: {
        name: input.name.trim(),
        startsAt,
        endsAt,
        gracePeriodEndsAt,
        status,
        createdById: input.createdById,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: input.createdById,
        action: "CHURCH_REGIME_CREATED",
        entityType: "CHURCH_REGIME",
        entityId: regime.id,
        details: {
          name: regime.name,
          startsAt: regime.startsAt.toISOString(),
          endsAt: regime.endsAt.toISOString(),
          gracePeriodEndsAt: regime.gracePeriodEndsAt.toISOString(),
          status: regime.status,
        },
      },
    });

    return regime;
  });
}

/**
 * Run periodically or before lifecycle-sensitive operations.
 * Safe to run repeatedly: each transition is guarded by the
 * regime's current status.
 */
export async function processChurchRegimeLifecycle(now = new Date()) {
  const regimes = await prisma.churchRegime.findMany({
    where: {
      status: {
        in: ["PLANNED", "ACTIVE", "GRACE_PERIOD"],
      },
    },
    select: {
      id: true,
      name: true,
      startsAt: true,
      endsAt: true,
      gracePeriodEndsAt: true,
      status: true,
    },
  });

  let transitioned = 0;

  for (const regime of regimes) {
    let nextStatus:
      | "ACTIVE"
      | "GRACE_PERIOD"
      | "TRANSITION_ELIGIBLE"
      | null = null;

    if (regime.status === "PLANNED" && now >= regime.startsAt) {
      nextStatus =
        now <= regime.endsAt
          ? "ACTIVE"
          : now <= regime.gracePeriodEndsAt
            ? "GRACE_PERIOD"
            : "TRANSITION_ELIGIBLE";
    } else if (
      regime.status === "ACTIVE" &&
      now > regime.endsAt
    ) {
      nextStatus =
        now <= regime.gracePeriodEndsAt
          ? "GRACE_PERIOD"
          : "TRANSITION_ELIGIBLE";
    } else if (
      regime.status === "GRACE_PERIOD" &&
      now > regime.gracePeriodEndsAt
    ) {
      nextStatus = "TRANSITION_ELIGIBLE";
    }

    if (!nextStatus) continue;

    const changed = await prisma.$transaction(async (tx) => {
      const result = await tx.churchRegime.updateMany({
        where: {
          id: regime.id,
          status: regime.status,
        },
        data: {
          status: nextStatus,
        },
      });

      if (result.count !== 1) return false;

      await tx.auditLog.create({
        data: {
          action: "CHURCH_REGIME_STATUS_CHANGED",
          entityType: "CHURCH_REGIME",
          entityId: regime.id,
          details: {
            regimeName: regime.name,
            previousStatus: regime.status,
            newStatus: nextStatus,
            processedAt: now.toISOString(),
          },
        },
      });

      return true;
    });

    if (changed) transitioned += 1;
  }

  return {
    checked: regimes.length,
    transitioned,
  };
}