
import "server-only";

import { Prisma } from "../../../generated/prisma/client";
import { prisma } from "@/lib/db/prisma";

export function runInTransaction<T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
  isolationLevel: Prisma.TransactionIsolationLevel =
    Prisma.TransactionIsolationLevel.ReadCommitted
): Promise<T> {
  return prisma.$transaction(operation, {
    isolationLevel,
  });
}
