
import "server-only";

import { userRepository } from "@/server/repositories/user.repository";

export const userService = {
  /**
   * Retrieve a user by ID.
   */
  async getUserById(id: string) {
    if (!id?.trim()) {
      throw new Error("A valid user ID is required.");
    }

    return userRepository.findById(id);
  },

  /**
   * Retrieve all registered users.
   */
  async getAllUsers() {
    return userRepository.findAll();
  },

  /**
   * Check whether an email address is already registered.
   */
  async emailExists(email: string) {
    if (!email?.trim()) {
      throw new Error("An email address is required.");
    }

    const user = await userRepository.findByEmail(email);

    return user !== null;
  },
};
