
import "server-only";

import { createHash } from "node:crypto";
import { loginRateLimitRepository } from "@/server/repositories/login-rate-limit.repository";

const RESET_REQUEST_LIMIT = 5;

function createKey(ipAddress: string) {
  const hash = createHash("sha256")
    .update(ipAddress.trim())
    .digest("hex");

  return `password-reset-ip:${hash}`;
}

export const passwordResetRateLimitService = {
  async isBlocked(ipAddress: string) {
    const blocked = await loginRateLimitRepository.findBlocked([
      createKey(ipAddress),
    ]);

    return blocked.length > 0;
  },

  async recordRequest(ipAddress: string) {
    return loginRateLimitRepository.recordFailure(
      createKey(ipAddress),
      RESET_REQUEST_LIMIT
    );
  },
};
