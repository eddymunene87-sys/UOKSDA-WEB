import "server-only";

import { prisma } from "@/lib/db/prisma";

export type PortalAuthorization = {
  allowed: boolean;
  isSystemAdministrator: boolean;
  transitionOnly: boolean;
  appointments: Array<{
    id: string;
    positionTitle: string;
    scope: string;
    departmentId: string | null;
    ministryId: string | null;
    docketId: string | null;
    scopeName: string | null;
    status: string;
    startsAt: Date;
    termEndsAt: Date;
  }>;
  reason: string;
};

type AppointmentRecord = {
  id: string;
  positionTitle: string;
  scope: string;
  status: string;
  departmentId: string | null;
  ministryId: string | null;
  docketId: string | null;
  department: { name: string } | null;
  ministry: { name: string } | null;
  docket: { name: string } | null;
  startsAt: Date;
  termEndsAt: Date;
  gracePeriodEndsAt: Date | null;
  regime: {
    status: string;
    gracePeriodEndsAt: Date;
    handover: { status: string } | null;
  } | null;
};

function toAuthorizedAppointment(appointment: AppointmentRecord) {
  return {
    id: appointment.id,
    positionTitle: appointment.positionTitle,
    scope: appointment.scope,
    departmentId: appointment.departmentId,
    ministryId: appointment.ministryId,
    docketId: appointment.docketId,
    scopeName:
      appointment.department?.name ??
      appointment.ministry?.name ??
      appointment.docket?.name ??
      null,
    status: appointment.status,
    startsAt: appointment.startsAt,
    termEndsAt: appointment.termEndsAt,
  };
}

export async function authorizePortalAccess(
  userId: string
): Promise<PortalAuthorization> {
  const denied: PortalAuthorization = {
    allowed: false,
    isSystemAdministrator: false,
    transitionOnly: false,
    appointments: [],
    reason: "NO_VALID_LEADERSHIP_APPOINTMENT",
  };

  const now = new Date();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      role: true,
      status: true,
      appointments: {
        where: {
          status: { in: ["ACTIVE", "COMPLETED", "EXPIRED"] },
          startsAt: { lte: now },
        },
        select: {
          id: true,
          positionTitle: true,
          scope: true,
          status: true,
          departmentId: true,
          ministryId: true,
          docketId: true,
          startsAt: true,
          termEndsAt: true,
          gracePeriodEndsAt: true,
          department: { select: { name: true } },
          ministry: { select: { name: true } },
          docket: { select: { name: true } },
          regime: {
            select: {
              status: true,
              gracePeriodEndsAt: true,
              handover: {
                select: { status: true },
              },
            },
          },
        },
      },
    },
  });

  if (!user || user.status !== "ACTIVE") {
    return {
      ...denied,
      reason: "USER_INACTIVE_OR_NOT_FOUND",
    };
  }

  if (user.role === "SYSTEM_ADMINISTRATOR") {
    return {
      allowed: true,
      isSystemAdministrator: true,
      transitionOnly: false,
      appointments: [],
      reason: "SYSTEM_ADMINISTRATOR",
    };
  }

  if (user.role !== "LEADERSHIP") {
    return denied;
  }

  const validAppointments = user.appointments.filter((appointment) => {
    if (appointment.status !== "ACTIVE") return false;

    if (
      appointment.regime &&
      !["ACTIVE", "GRACE_PERIOD", "COMPLETED"].includes(
        appointment.regime.status
      )
    ) {
      return false;
    }

    const effectiveEnd =
      appointment.regime?.status === "COMPLETED"
        ? appointment.termEndsAt
        : appointment.regime?.gracePeriodEndsAt ??
          appointment.gracePeriodEndsAt ??
          appointment.termEndsAt;

    return now <= effectiveEnd;
  });

  if (validAppointments.length > 0) {
    return {
      allowed: true,
      isSystemAdministrator: false,
      transitionOnly: false,
      appointments: validAppointments.map(toAuthorizedAppointment),
      reason: "ACTIVE_LEADERSHIP_APPOINTMENT",
    };
  }

  const transitionAppointment = user.appointments.find((appointment) => {
    const isFirstElder =
      appointment.positionTitle.trim().toLowerCase() === "first elder" &&
      appointment.scope === "CHURCH";

    if (!isFirstElder || !appointment.regime) return false;

    const handoverAlreadyConfirmed =
      appointment.regime.handover?.status === "CONFIRMED";

    return (
      ["ACTIVE", "COMPLETED", "EXPIRED"].includes(appointment.status) &&
      appointment.regime.status === "TRANSITION_ELIGIBLE" &&
      now > appointment.regime.gracePeriodEndsAt &&
      !handoverAlreadyConfirmed
    );
  });

  if (transitionAppointment) {
    return {
      allowed: true,
      isSystemAdministrator: false,
      transitionOnly: true,
      appointments: [toAuthorizedAppointment(transitionAppointment)],
      reason: "FIRST_ELDER_TRANSITION_ONLY",
    };
  }

  return {
    ...denied,
    reason: "LEADERSHIP_APPOINTMENT_EXPIRED",
  };
}