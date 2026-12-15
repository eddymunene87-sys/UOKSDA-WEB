import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config();

const { PrismaPg } = await import("@prisma/adapter-pg");
const { PrismaClient } = await import("../generated/prisma/client.ts");

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL,
  }),
});

try {
  const [regimes, appointments, administrators] = await Promise.all([
    prisma.churchRegime.count(),
    prisma.leadershipAppointment.count(),
    prisma.user.count({
      where: { role: "SYSTEM_ADMINISTRATOR" }
    })
  ]);

  console.log("\nDATABASE SAFETY CHECK");
  console.log("Church regimes:", regimes);
  console.log("Leadership appointments:", appointments);
  console.log("System Administrator accounts:", administrators);
} finally {
  await prisma.$disconnect();
}

