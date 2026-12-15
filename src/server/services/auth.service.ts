
import "server-only";

import { userRepository } from "@/server/repositories/user.repository";
import { sessionService } from "@/server/services/session.service";
import { auditLogService } from "@/server/services/audit-log.service";
import { verifyPassword } from "@/server/services/password.service";
import { loginRateLimitService } from "@/server/services/login-rate-limit.service";
import { AppError } from "@/server/errors/app-error";

const DUMMY_HASH = [
  "scrypt",
  "16384",
  "8",
  "1",
  "00112233445566778899aabbccddeeff",
  "0".repeat(128),
].join("$");

type LoginMetadata = {
  ipAddress?: string;
  userAgent?: string;
};

export const authService = {
  async login(
    email: string,
    password: string,
    metadata: LoginMetadata = {}
  ) {
    const normalizedEmail = email.toLowerCase().trim();

    // Check restrictions before performing password verification.
    const blocked = await loginRateLimitService.isBlocked(
      normalizedEmail,
      metadata.ipAddress
    );

    if (blocked) {
      return null;
    }

    const user = await userRepository.findByEmail(normalizedEmail);

    const passwordMatches = await verifyPassword(
      password,
      user?.passwordHash ?? DUMMY_HASH
    );

    if (
      !user ||
      user.status !== "ACTIVE" ||
      !passwordMatches
    ) {
      await loginRateLimitService.recordFailure(
        normalizedEmail,
        metadata.ipAddress
      );

      await auditLogService.recordActivity({
        action: "LOGIN_FAILED",
        entityType: "AUTHENTICATION",
        details: {
          reason: "INVALID_CREDENTIALS_OR_INACTIVE_ACCOUNT",
        },
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      });

      return null;
    }

    // A correct password resets this email's failure counter.
    // The independent IP counter is deliberately retained.
    await loginRateLimitService.resetEmail(email, metadata.ipAddress);

    let created: Awaited<ReturnType<typeof sessionService.createSession>>;

    try {
      created = await sessionService.createSession(user.id, metadata, {
        expectedPasswordHash: user.passwordHash,
      });
    } catch (error) {
      if (
        !(error instanceof AppError) ||
        ![
          "CREDENTIALS_CHANGED_DURING_LOGIN",
          "USER_NOT_ACTIVE",
        ].includes(error.code)
      ) {
        throw error;
      }

      await loginRateLimitService.recordFailure(
        normalizedEmail,
        metadata.ipAddress
      );
      await auditLogService.recordActivity({
        action: "LOGIN_FAILED",
        entityType: "AUTHENTICATION",
        details: {
          reason: error.code,
        },
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      });
      return null;
    }

    try {
      await auditLogService.recordActivity({
        actorId: user.id,
        action: "LOGIN_SUCCESS",
        entityType: "AUTHENTICATION",
        entityId: created.session.id,
        details: {
          sessionId: created.session.id,
        },
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      });
    } catch (error) {
      await sessionService.revokeSession(
        created.session.id,
        "LOGIN_AUDIT_FAILURE"
      );

      throw error;
    }

    return {
      token: created.token,
      expiresAt: created.session.expiresAt,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    };
  },
};
