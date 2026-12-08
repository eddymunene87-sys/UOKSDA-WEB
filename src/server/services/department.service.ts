
import "server-only";

import { departmentRepository } from "@/server/repositories/department.repository";

export const departmentService = {
  /**
   * Retrieve all departments and their active ministries.
   */
  async getAllDepartments() {
    return departmentRepository.findAll();
  },

  /**
   * Retrieve a department by its ID.
   */
  async getDepartmentById(id: string) {
    if (!id?.trim()) {
      throw new Error("A valid department ID is required.");
    }

    return departmentRepository.findById(id);
  },

  /**
   * Retrieve a department by its slug.
   */
  async getDepartmentBySlug(slug: string) {
    if (!slug?.trim()) {
      throw new Error("A department slug is required.");
    }

    return departmentRepository.findBySlug(slug);
  },
};
