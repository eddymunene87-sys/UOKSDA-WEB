
import "server-only";

import { leadershipAppointmentRepository } from "@/server/repositories/leadership-appointment.repository";

export const leadershipAppointmentService = {
  async getAllAppointments() {
    return leadershipAppointmentRepository.findAll();
  },

  async getAppointmentsByStatus(
    status: "PENDING" | "ACTIVE" | "COMPLETED" | "EXPIRED" | "REVOKED"
  ) {
    return leadershipAppointmentRepository.findByStatus(status);
  },

  async getAppointmentById(id: string) {
    if (!id?.trim()) {
      throw new Error("A valid appointment ID is required.");
    }

    return leadershipAppointmentRepository.findById(id);
  },

  async getAppointmentsByUser(userId: string) {
    if (!userId?.trim()) {
      throw new Error("A valid user ID is required.");
    }

    return leadershipAppointmentRepository.findByUserId(userId);
  },

  async getActiveAppointmentsByUser(userId: string) {
    if (!userId?.trim()) {
      throw new Error("A valid user ID is required.");
    }

    return leadershipAppointmentRepository.findActiveByUserId(userId);
  },
};
