
import "server-only";

import { ministryRepository } from "@/server/repositories/ministry.repository";

export const ministryService = {
  async getAllMinistries() {
    return ministryRepository.findAll();
  },

  async getActiveMinistries() {
    return ministryRepository.findAllActive();
  },

  async getMinistryById(id: string) {
    if (!id?.trim()) {
      throw new Error("A valid ministry ID is required.");
    }

    return ministryRepository.findById(id);
  },

  async getMinistryBySlug(slug: string) {
    if (!slug?.trim()) {
      throw new Error("A ministry slug is required.");
    }

    return ministryRepository.findBySlug(slug);
  },

  async getMinistriesByDepartment(departmentId: string) {
    if (!departmentId?.trim()) {
      throw new Error("A valid department ID is required.");
    }

    return ministryRepository.findByDepartmentId(departmentId);
  },
};
