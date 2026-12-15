
import "server-only";

import { createHash } from "node:crypto";
import { loginRateLimitRepository } from "@/server/repositories/login-rate-limit.repository";

const EMAIL_IP_LIMIT = 5;
const IP_LIMIT = 20;

function hashIdentifier(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function emailIpKey(email: string, ipAddress: string) {
  const normalizedEmail = email.toLowerCase().trim();
  const normalizedIp = ipAddress.trim();

  return `email-ip:${hashIdentifier(`${normalizedEmail}:${normalizedIp}`)}`;
}

function ipKey(ipAddress: string) {
  return `ip:${hashIdentifier(ipAddress.trim())}`;
}

export const loginRateLimitService = {
  async isBlocked(email: string, ipAddress?: string) {
    // Without a known IP, do not create a global email lockout.
    if (!ipAddress?.trim()) return false;

    const keys = [
      emailIpKey(email, ipAddress),
      ipKey(ipAddress),
    ];

    const blocked = await loginRateLimitRepository.findBlocked(keys);
    return blocked.length > 0;
  },

  async recordFailure(email: string, ipAddress?: string) {
    if (!ipAddress?.trim()) {
      return { emailBlocked: false, ipBlocked: false };
    }

    const emailResult = await loginRateLimitRepository.recordFailure(
      emailIpKey(email, ipAddress),
      EMAIL_IP_LIMIT
    );

    const ipResult = await loginRateLimitRepository.recordFailure(
      ipKey(ipAddress),
      IP_LIMIT
    );

    return {
      emailBlocked: Boolean(emailResult?.blockedUntil),
      ipBlocked: Boolean(ipResult?.blockedUntil),
    };
  },

  resetEmail(email: string, ipAddress?: string) {
    if (!ipAddress?.trim()) return Promise.resolve({ count: 0 });

    return loginRateLimitRepository.reset(
      emailIpKey(email, ipAddress)
    );
  },
};
