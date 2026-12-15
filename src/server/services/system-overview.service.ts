
import "server-only";

import { prisma } from "@/lib/db/prisma";

export async function getSystemOverview() {
  const now = new Date();

  const [
    totalUsers,
    usersByStatus,
    totalDepartments,
    activeDepartments,
    totalMinistries,
    activeMinistries,
    totalDockets,
    activeDockets,
    totalAppointments,
    appointmentsByStatus,
    totalDocuments,
    documentsByStatus,
    activeSessions,
    currentRegime,
    recentActivity,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.department.count(),
    prisma.department.count({ where: { isActive: true } }),
    prisma.ministry.count(),
    prisma.ministry.count({ where: { isActive: true } }),
    prisma.docket.count(),
    prisma.docket.count({ where: { isActive: true } }),
    prisma.leadershipAppointment.count(),
    prisma.leadershipAppointment.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.document.count(),
    prisma.document.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.session.count({
      where: {
        revokedAt: null,
        expiresAt: { gt: now },
      },
    }),
    prisma.churchRegime.findFirst({
      where: {
        status: {
          in: ["ACTIVE", "GRACE_PERIOD", "TRANSITION_ELIGIBLE"],
        },
      },
      orderBy: { endsAt: "desc" },
    }),
    prisma.auditLog.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      include: {
        actor: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
    }),
  ]);

  return {
    users: {
      total: totalUsers,
      byStatus: usersByStatus,
    },
    departments: {
      total: totalDepartments,
      active: activeDepartments,
    },
    ministries: {
      total: totalMinistries,
      active: activeMinistries,
    },
    dockets: {
      total: totalDockets,
      active: activeDockets,
    },
    appointments: {
      total: totalAppointments,
      byStatus: appointmentsByStatus,
    },
    documents: {
      total: totalDocuments,
      byStatus: documentsByStatus,
    },
    activeSessions,
    currentRegime,
    recentActivity,
  };
}
