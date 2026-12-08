
import "server-only";

import { docketRepository } from "@/server/repositories/docket.repository";

export const docketService = {
  async getAllDockets() {
    return docketRepository.findAll();
  },

  async getActiveDockets() {
    return docketRepository.findAllActive();
  },

  async getDocketById(id: string) {
    if (!id?.trim()) {
      throw new Error("A valid docket ID is required.");
    }

    return docketRepository.findById(id);
  },

  async getDocketBySlug(slug: string) {
    if (!slug?.trim()) {
      throw new Error("A docket slug is required.");
    }

    return docketRepository.findBySlug(slug);
  },

  async getDocketWithAppointments(id: string) {
    if (!id?.trim()) {
      throw new Error("A valid docket ID is required.");
    }

    return docketRepository.findWithAppointments(id);
  },
};
