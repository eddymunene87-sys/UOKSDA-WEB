
import "server-only";

import { prisma } from "@/lib/db/prisma";

export const ministryRepository = {
  /**
   * Retrieve all ministries.
   */
  findAll() {
    return prisma.ministry.findMany({
      orderBy: {
        name: "asc",
      },
      include: {
        department: true,
      },
    });
  },

  /**
   * Retrieve all active ministries.
   */
  findAllActive() {
    return prisma.ministry.findMany({
      where: {
        isActive: true,
      },
      orderBy: {
        name: "asc",
      },
      include: {
        department: true,
      },
    });
  },

  /**
   * Find a ministry by its unique ID.
   */
  findById(id: string) {
    return prisma.ministry.findUnique({
      where: { id },
      include: {
        department: true,
      },
    });
  },

  /**
   * Find a ministry using its URL-friendly slug.
   */
  findBySlug(slug: string) {
    return prisma.ministry.findUnique({
      where: { slug },
      include: {
        department: true,
      },
    });
  },

  /**
   * Retrieve ministries belonging to a specific department.
   */
  findByDepartmentId(departmentId: string) {
    return prisma.ministry.findMany({
      where: {
        departmentId,
        isActive: true,
      },
      orderBy: {
        name: "asc",
      },
    });
  },
};
