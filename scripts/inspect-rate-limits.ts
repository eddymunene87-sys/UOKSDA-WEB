import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const records = await prisma.loginRateLimit.findMany({
    orderBy: { updatedAt: "desc" },
    take: 10,
  });

  console.table(records);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());