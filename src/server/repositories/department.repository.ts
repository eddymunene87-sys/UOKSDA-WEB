
import "server-only";

import { prisma } from "@/lib/db/prisma";

export const departmentRepository = {
  /**
   * Retrieve all departments.
   */
  findAll() {
    return prisma.department.findMany({
      orderBy: {
        name: "asc",
      },
      include: {
        ministries: {
          where: {
            isActive: true,
          },
          orderBy: {
            name: "asc",
          },
        },
      },
    });
  },

  /**
   * Find a department by its unique ID.
   */
  findById(id: string) {
    return prisma.department.findUnique({
      where: { id },
      include: {
        ministries: {
          orderBy: {
            name: "asc",
          },
        },
      },
    });
  },

  /**
   * Find a department using its URL-friendly slug.
   */
  findBySlug(slug: string) {
    return prisma.department.findUnique({
      where: { slug },
      include: {
        ministries: {
          where: {
            isActive: true,
          },
          orderBy: {
            name: "asc",
          },
        },
      },
    });
  },
};
