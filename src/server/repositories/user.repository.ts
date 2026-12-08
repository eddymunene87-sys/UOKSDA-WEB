    
import "server-only";

import { prisma } from "@/lib/db/prisma";

export const userRepository = {
  /**
   * Find a user by their email address.
   * Includes passwordHash for authentication purposes.
   */
  findByEmail(email: string) {
    return prisma.user.findUnique({
      where: {
        email: email.toLowerCase().trim(),
      },
    });
  },

  /**
   * Find a user by their unique ID.
   * Does not expose the password hash.
   */
  findById(id: string) {
    return prisma.user.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  },

  /**
   * Retrieve all users, newest first.
   */
  findAll() {
    return prisma.user.findMany({
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  },
};
