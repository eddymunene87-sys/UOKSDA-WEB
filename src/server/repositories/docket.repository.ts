
import "server-only";

import { prisma } from "@/lib/db/prisma";

export const docketRepository = {
  /**
   * Retrieve all dockets.
   */
  findAll() {
    return prisma.docket.findMany({
      orderBy: {
        name: "asc",
      },
    });
  },

  /**
   * Retrieve active dockets.
   */
  findAllActive() {
    return prisma.docket.findMany({
      where: {
        isActive: true,
      },
      orderBy: {
        name: "asc",
      },
    });
  },

  /**
   * Find a docket by its ID.
   */
  findById(id: string) {
    return prisma.docket.findUnique({
      where: { id },
    });
  },

  /**
   * Find a docket by its slug.
   */
  findBySlug(slug: string) {
    return prisma.docket.findUnique({
      where: { slug },
    });
  },

  /**
   * Retrieve appointments associated with a docket.
   */
  findWithAppointments(id: string) {
    return prisma.docket.findUnique({
      where: { id },
      include: {
        appointments: {
          orderBy: {
            startsAt: "desc",
          },
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
                status: true,
              },
            },
          },
        },
      },
    });
  },
};
