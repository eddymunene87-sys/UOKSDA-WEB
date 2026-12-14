
import "server-only";

import { Prisma } from "../../../generated/prisma/client";
import { prisma } from "@/lib/db/prisma";

export const loginRateLimitRepository = {
  async findBlocked(keys: string[]) {
    if (keys.length === 0) return [];

    return prisma.$queryRaw<
      { key: string; blockedUntil: Date | null }[]
    >`
      SELECT "key", "blockedUntil"
      FROM "LoginRateLimit"
      WHERE "key" IN (${Prisma.join(keys)})
        AND "blockedUntil" > timezone('UTC', NOW())
    `;
  },
  async recordFailure(key: string, limit: number) {
    const rows = await prisma.$queryRaw<
      { attemptCount: number; blockedUntil: Date | null }[]
    >`
      INSERT INTO "LoginRateLimit"
        ("key", "attemptCount", "windowStartedAt", "blockedUntil", "updatedAt")
      VALUES (
        ${key},
        1,
        timezone('UTC', NOW()),
        CASE
          WHEN ${limit} <= 1
          THEN timezone('UTC', NOW()) + INTERVAL '15 minutes'
          ELSE NULL
        END,
        timezone('UTC', NOW())
      )
      ON CONFLICT ("key")
      DO UPDATE SET
        "attemptCount" = CASE
          WHEN
            "LoginRateLimit"."windowStartedAt"
              <= timezone('UTC', NOW()) - INTERVAL '15 minutes'
            OR (
              "LoginRateLimit"."blockedUntil" IS NOT NULL
              AND "LoginRateLimit"."blockedUntil" <= timezone('UTC', NOW())
            )
          THEN 1
          ELSE "LoginRateLimit"."attemptCount" + 1
        END,

        "windowStartedAt" = CASE
          WHEN
            "LoginRateLimit"."windowStartedAt"
              <= timezone('UTC', NOW()) - INTERVAL '15 minutes'
            OR (
              "LoginRateLimit"."blockedUntil" IS NOT NULL
              AND "LoginRateLimit"."blockedUntil" <= timezone('UTC', NOW())
            )
          THEN timezone('UTC', NOW())
          ELSE "LoginRateLimit"."windowStartedAt"
        END,

        "blockedUntil" = CASE
          WHEN
            "LoginRateLimit"."windowStartedAt"
              <= timezone('UTC', NOW()) - INTERVAL '15 minutes'
            OR (
              "LoginRateLimit"."blockedUntil" IS NOT NULL
              AND "LoginRateLimit"."blockedUntil" <= timezone('UTC', NOW())
            )
          THEN CASE
            WHEN ${limit} <= 1
            THEN timezone('UTC', NOW()) + INTERVAL '15 minutes'
            ELSE NULL
          END

          WHEN "LoginRateLimit"."attemptCount" + 1 >= ${limit}
          THEN timezone('UTC', NOW()) + INTERVAL '15 minutes'

          ELSE "LoginRateLimit"."blockedUntil"
        END,

        "updatedAt" = timezone('UTC', NOW())

      RETURNING
        "attemptCount" AS "attemptCount",
        "blockedUntil" AS "blockedUntil"
    `;

    return rows[0];
  },

  reset(key: string) {
    return prisma.loginRateLimit.deleteMany({
      where: { key },
    });
  },
};

