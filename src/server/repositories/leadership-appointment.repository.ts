
import "server-only";

import { prisma } from "@/lib/db/prisma";

const appointmentRelations = {
  user: {
    select: {
      id: true,
      fullName: true,
      email: true,
      status: true,
    },
  },
  department: true,
  ministry: true,
  docket: true,
};

export const leadershipAppointmentRepository = {
  /**
   * Retrieve all leadership appointments.
   */
  findAll() {
    return prisma.leadershipAppointment.findMany({
      orderBy: {
        startsAt: "desc",
      },
      include: appointmentRelations,
    });
  },

  /**
   * Retrieve appointments with a particular status.
   */
  findByStatus(status: "PENDING" | "ACTIVE" | "COMPLETED" | "EXPIRED" | "REVOKED") {
    return prisma.leadershipAppointment.findMany({
      where: { status },
      orderBy: {
        startsAt: "desc",
      },
      include: appointmentRelations,
    });
  },

  /**
   * Find one appointment by ID.
   */
  findById(id: string) {
    return prisma.leadershipAppointment.findUnique({
      where: { id },
      include: appointmentRelations,
    });
  },

  /**
   * Retrieve all appointments belonging to a user.
   */
  findByUserId(userId: string) {
    return prisma.leadershipAppointment.findMany({
      where: { userId },
      orderBy: {
        startsAt: "desc",
      },
      include: appointmentRelations,
    });
  },

  /**
   * Retrieve active appointments belonging to a user.
   */
  findActiveByUserId(userId: string) {
    return prisma.leadershipAppointment.findMany({
      where: {
        userId,
        status: "ACTIVE",
      },
      orderBy: {
        startsAt: "desc",
      },
      include: appointmentRelations,
    });
  },
};
