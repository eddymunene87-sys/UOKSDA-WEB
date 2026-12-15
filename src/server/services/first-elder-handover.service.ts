import "server-only";

import { prisma } from "@/lib/db/prisma";

type InitiateHandoverInput = {
  regimeId: string;
  incomingAppointmentId: string;
  actorUserId: string;
  notes?: string;
};

function isFirstElder(positionTitle: string, scope: string) {
  return (
    positionTitle.trim().toLowerCase() === "first elder" &&
    scope === "CHURCH"
  );
}

export async function initiateFirstElderHandover(
  input: InitiateHandoverInput
) {
  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const regime = await tx.churchRegime.findUnique({
      where: { id: input.regimeId },
      include: {
        appointments: {
          include: {
            user: {
              select: {
                id: true,
                status: true,
              },
            },
          },
        },
      },
    });

    if (!regime || regime.status !== "TRANSITION_ELIGIBLE") {
      throw new Error("This regime is not eligible for handover.");
    }

    const outgoing = regime.appointments.find(
      (appointment) =>
        isFirstElder(appointment.positionTitle, appointment.scope) &&
        appointment.userId === input.actorUserId &&
        appointment.status === "ACTIVE"
    );

    if (!outgoing || outgoing.user.status !== "ACTIVE") {
      throw new Error(
        "Only the outgoing First Elder can initiate this handover."
      );
    }

    const incoming = regime.appointments.find(
      (appointment) =>
        appointment.id === input.incomingAppointmentId
    );

    if (
      !incoming ||
      !isFirstElder(incoming.positionTitle, incoming.scope) ||
      incoming.status !== "PENDING" ||
      incoming.user.status !== "ACTIVE" ||
      incoming.startsAt > now ||
      incoming.termEndsAt < now ||
      incoming.userId === outgoing.userId
    ) {
      throw new Error(
        "The incoming First Elder appointment is invalid."
      );
    }

    const existingHandover = await tx.firstElderHandover.findUnique({
      where: { regimeId: regime.id },
    });

    if (existingHandover) {
      throw new Error(
        "A handover record already exists for this regime."
      );
    }

    const handover = await tx.firstElderHandover.create({
      data: {
        regimeId: regime.id,
        outgoingAppointmentId: outgoing.id,
        incomingAppointmentId: incoming.id,
        initiatedById: input.actorUserId,
        notes: input.notes?.trim() || null,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: input.actorUserId,
        action: "FIRST_ELDER_HANDOVER_INITIATED",
        entityType: "FIRST_ELDER_HANDOVER",
        entityId: handover.id,
        details: {
          regimeId: regime.id,
          outgoingAppointmentId: outgoing.id,
          incomingAppointmentId: incoming.id,
        },
      },
    });

    return handover;
  });
}

export async function confirmFirstElderHandover(
  handoverId: string,
  actorUserId: string
) {
  return prisma.$transaction(async (tx) => {
    const handover = await tx.firstElderHandover.findUnique({
      where: { id: handoverId },
      include: {
        regime: true,
        outgoingAppointment: {
          include: {
            user: {
              select: {
                id: true,
                status: true,
              },
            },
          },
        },
        incomingAppointment: {
          include: {
            user: {
              select: {
                id: true,
                status: true,
              },
            },
          },
        },
      },
    });

    if (!handover || handover.status !== "PENDING") {
      throw new Error("No pending handover was found.");
    }

    if (handover.initiatedById !== actorUserId) {
      throw new Error(
        "Only the outgoing First Elder who initiated the handover can confirm it."
      );
    }

    const outgoing = handover.outgoingAppointment;
    const incoming = handover.incomingAppointment;
    const now = new Date();

    if (
      !isFirstElder(outgoing.positionTitle, outgoing.scope) ||
      outgoing.userId !== actorUserId ||
      outgoing.status !== "ACTIVE" ||
      outgoing.user.status !== "ACTIVE"
    ) {
      throw new Error("The outgoing First Elder appointment is no longer valid.");
    }

    if (
      !isFirstElder(incoming.positionTitle, incoming.scope) ||
      incoming.status !== "PENDING" ||
      incoming.user.status !== "ACTIVE" ||
      incoming.startsAt > now ||
      incoming.termEndsAt < now ||
      incoming.userId === outgoing.userId
    ) {
      throw new Error("The incoming First Elder appointment is no longer valid.");
    }

    if (handover.regime.status !== "TRANSITION_ELIGIBLE") {
      throw new Error("The regime is not ready for handover confirmation.");
    }

    const handoverUpdate = await tx.firstElderHandover.updateMany({
      where: {
        id: handover.id,
        status: "PENDING",
      },
      data: {
        status: "CONFIRMED",
        confirmedById: actorUserId,
        confirmedAt: now,
      },
    });

    if (handoverUpdate.count !== 1) {
      throw new Error("The handover has already been processed.");
    }

    const outgoingUpdate = await tx.leadershipAppointment.updateMany({
      where: {
        id: outgoing.id,
        userId: actorUserId,
        status: "ACTIVE",
      },
      data: {
        status: "COMPLETED",
      },
    });

    if (outgoingUpdate.count !== 1) {
      throw new Error("Could not complete the outgoing appointment.");
    }

    const incomingUpdate = await tx.leadershipAppointment.updateMany({
      where: {
        id: incoming.id,
        status: "PENDING",
        startsAt: { lte: now },
        termEndsAt: { gte: now },
      },
      data: {
        status: "ACTIVE",
      },
    });

    if (incomingUpdate.count !== 1) {
      throw new Error("Could not activate the incoming appointment.");
    }

    const regimeUpdate = await tx.churchRegime.updateMany({
      where: {
        id: handover.regimeId,
        status: "TRANSITION_ELIGIBLE",
      },
      data: {
        status: "COMPLETED",
      },
    });

    if (regimeUpdate.count !== 1) {
      throw new Error("Could not complete the church regime.");
    }

    // Keep session revocation inside this transaction so it is
    // committed or rolled back together with the handover.
    const revokedSessions = await tx.session.updateMany({
      where: {
        userId: outgoing.userId,
        revokedAt: null,
      },
      data: {
        revokedAt: now,
        revocationReason: "FIRST_ELDER_HANDOVER_COMPLETED",
      },
    });

    await tx.auditLog.createMany({
      data: [
        {
          actorId: actorUserId,
          action: "FIRST_ELDER_HANDOVER_CONFIRMED",
          entityType: "FIRST_ELDER_HANDOVER",
          entityId: handover.id,
          details: {
            regimeId: handover.regimeId,
            incomingAppointmentId: incoming.id,
            outgoingAppointmentId: outgoing.id,
            confirmedAt: now.toISOString(),
          },
        },
        {
          actorId: actorUserId,
          action: "FIRST_ELDER_APPOINTMENT_COMPLETED",
          entityType: "LEADERSHIP_APPOINTMENT",
          entityId: outgoing.id,
          details: {
            handoverId: handover.id,
            userId: outgoing.userId,
          },
        },
        {
          actorId: actorUserId,
          action: "FIRST_ELDER_APPOINTMENT_ACTIVATED",
          entityType: "LEADERSHIP_APPOINTMENT",
          entityId: incoming.id,
          details: {
            handoverId: handover.id,
            userId: incoming.userId,
          },
        },
        {
          actorId: actorUserId,
          action: "CHURCH_REGIME_COMPLETED",
          entityType: "CHURCH_REGIME",
          entityId: handover.regimeId,
          details: {
            handoverId: handover.id,
          },
        },
        {
          actorId: actorUserId,
          action: "OUTGOING_FIRST_ELDER_SESSIONS_REVOKED",
          entityType: "SESSION",
          details: {
            userId: outgoing.userId,
            revokedCount: revokedSessions.count,
            reason: "FIRST_ELDER_HANDOVER_COMPLETED",
          },
        },
      ],
    });

    return {
      success: true,
      handoverId: handover.id,
      outgoingAppointmentId: outgoing.id,
      incomingAppointmentId: incoming.id,
      revokedSessions: revokedSessions.count,
      confirmedAt: now,
    };
  });
}