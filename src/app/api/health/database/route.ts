
import { prisma } from "@/lib/db/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;

    return Response.json(
      {
        status: "healthy",
        database: "connected",
        message: "PostgreSQL connection successful.",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Database health check failed:", error);

    return Response.json(
      {
        status: "unhealthy",
        database: "disconnected",
        message: "Unable to connect to the database.",
      },
      { status: 503 }
    );
  }
}
