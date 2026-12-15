
import "dotenv/config";

import {
  randomBytes,
  scrypt as scryptCallback,
} from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

async function hashPassword(password: string): Promise<string> {
  if (password.length < 12 || password.length > 256) {
    throw new Error("Password must contain 12–256 characters.");
  }

  const salt = randomBytes(16);

  const derivedKey = await new Promise<Buffer>((resolve, reject) => {
    scryptCallback(
      password,
      salt,
      64,
      {
        N: 16384,
        r: 8,
        p: 1,
        maxmem: 64 * 1024 * 1024,
      },
      (error, key) => {
        if (error) reject(error);
        else resolve(key as Buffer);
      }
    );
  });

  return [
    "scrypt",
    16384,
    8,
    1,
    salt.toString("hex"),
    derivedKey.toString("hex"),
  ].join("$");
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  const fullName = process.env.ADMIN_FULL_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!connectionString || !fullName || !email || !password) {
    throw new Error("Required environment variables are missing.");
  }

  if (fullName.length < 2 || fullName.length > 120) {
    throw new Error("Enter a valid administrator name.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid administrator email.");
  }

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      throw new Error(
        "This email already belongs to an account. No account was created."
      );
    }

    const administratorCount = await prisma.user.count({
      where: { role: "SYSTEM_ADMINISTRATOR" },
    });

    if (administratorCount > 0) {
      throw new Error(
        "A System Administrator already exists. Provisioning stopped."
      );
    }

    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        fullName,
        email,
        passwordHash,
        role: "SYSTEM_ADMINISTRATOR",
        status: "ACTIVE",
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        status: true,
      },
    });

    console.log("System Administrator created successfully.");
    console.table(user);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : "Unknown error";

  console.error("Administrator provisioning failed:", message);
  process.exitCode = 1;
});
