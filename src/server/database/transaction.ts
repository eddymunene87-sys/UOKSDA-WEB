
import "server-only";

import type { Prisma } from "../../../generated/prisma/client";
import { prisma } from "@/lib/db/prisma";

type TransactionOptions = {
  maxWait?: number;
  timeout?: number;
  isolationLevel?: Prisma.TransactionIsolationLevel;
};

export async function withTransaction<T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
  options: TransactionOptions = {}
): Promise<T> {
  return prisma.$transaction(operation, {
    maxWait: 5000,
    timeout: 10000,
    ...options,
  });
}
