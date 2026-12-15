import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { spawn, type ChildProcess } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  rm,
  writeFile,
} from "node:fs/promises";
import { once } from "node:events";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { createServer } from "node:net";
import dotenv from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { createProtectedDownloadUrl } from "../src/server/storage/download-link";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function getAvailablePort(): Promise<number> {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();

  if (!address || typeof address === "string") {
    throw new Error("Could not allocate a local test port.");
  }

  await new Promise<void>((resolveClose, reject) => {
    server.close((error) => {
      if (error) reject(error);
      else resolveClose();
    });
  });

  return address.port;
}

async function waitForServer(
  baseUrl: string,
  child: ChildProcess,
  getOutput: () => string
): Promise<void> {
  const deadline = Date.now() + 60_000;

  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Next server exited early.\n${getOutput()}`);
    }

    try {
      await fetch(`${baseUrl}/api/health/database`, {
        signal: AbortSignal.timeout(2_000),
      });
      return;
    } catch {
      await new Promise((resolveWait) => setTimeout(resolveWait, 300));
    }
  }

  throw new Error(`Next server did not become ready.\n${getOutput()}`);
}

async function main() {
  const baseConnectionString = process.env.DATABASE_URL;

  if (!baseConnectionString) {
    throw new Error("DATABASE_URL is required.");
  }

  const testUrl = new URL(baseConnectionString);
  testUrl.pathname = "/uoksda_phase4_test";
  const databaseUrl = testUrl.toString();
  const port = await getAvailablePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const cronSecret = randomBytes(32).toString("hex");
  const downloadSecret = randomBytes(32).toString("hex");
  process.env.DOCUMENT_DOWNLOAD_SECRET = downloadSecret;
  const fixtureName = `Phase 4 HTTP cron ${randomUUID()}`;
  const storageDir = await mkdtemp(join(tmpdir(), "uoksda-phase4-"));
  const prisma = new (await import("../generated/prisma/client")).PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
  let regimeId: string | undefined;
  let actorId: string | undefined;
  let child: ChildProcess | undefined;
  const testSessionHashes: string[] = [];
  let documentId: string | undefined;
  let documentVersionId: string | undefined;
  let storageKey: string | undefined;
  let output = "";

  try {
    const actor = await prisma.user.create({
      data: {
        fullName: fixtureName,
        email: `${randomUUID()}@phase4.test`,
        passwordHash: "phase4-test-only",
        role: "LEADERSHIP",
        status: "ACTIVE",
      },
    });
    actorId = actor.id;
    await prisma.leadershipAppointment.create({
      data: {
        userId: actor.id,
        positionTitle: "First Elder",
        scope: "CHURCH",
        status: "ACTIVE",
        startsAt: new Date(Date.now() - 86_400_000),
        termEndsAt: new Date(Date.now() + 365 * 86_400_000),
      },
    });

    const administrator = await prisma.user.findFirstOrThrow({
      where: { role: "SYSTEM_ADMINISTRATOR" },
      select: { id: true },
    });
    const adminToken = randomBytes(32).toString("hex");
    const actorToken = randomBytes(32).toString("hex");
    const sessionExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
    for (const [userId, token] of [
      [administrator.id, adminToken],
      [actor.id, actorToken],
    ]) {
      const tokenHash = createHash("sha256")
        .update(token)
        .digest("hex");
      testSessionHashes.push(tokenHash);
      await prisma.session.create({
        data: {
          tokenHash,
          userId,
          expiresAt: sessionExpiresAt,
        },
      });
    }

    storageKey = `documents/phase4-http/${randomUUID()}.pdf`;
    const storagePath = join(storageDir, ...storageKey.split("/"));
    await mkdir(join(storagePath, ".."), { recursive: true });
    await writeFile(storagePath, Buffer.from("%PDF-test"));

    const document = await prisma.document.create({
      data: {
        title: `Phase 4 HTTP download ${randomUUID()}`,
        scope: "CHURCH",
        visibility: "PRIVATE",
        status: "DRAFT",
        uploaderId: administrator.id,
      },
    });
    documentId = document.id;
    const version = await prisma.documentVersion.create({
      data: {
        documentId: document.id,
        versionNumber: 1,
        originalFileName: "phase4-report.pdf",
        storageKey,
        mimeType: "application/pdf",
        fileSize: BigInt(9),
        uploadedById: administrator.id,
      },
    });
    documentVersionId = version.id;
    await prisma.document.update({
      where: { id: document.id },
      data: { currentVersionId: version.id },
    });

    const now = new Date();
    const regime = await prisma.churchRegime.create({
      data: {
        name: fixtureName,
        startsAt: new Date(now.getTime() - 3 * 86_400_000),
        endsAt: new Date(now.getTime() - 2 * 86_400_000),
        gracePeriodEndsAt: new Date(now.getTime() - 86_400_000),
        status: "ACTIVE",
        createdById: actor.id,
      },
    });
    regimeId = regime.id;

    const nextCli = resolve("node_modules/next/dist/bin/next");
    child = spawn(
      process.execPath,
      [nextCli, "start", "--hostname", "127.0.0.1", "--port", String(port)],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          DATABASE_URL: databaseUrl,
          CRON_SECRET: cronSecret,
          DOCUMENT_DOWNLOAD_SECRET: downloadSecret,
          LOCAL_STORAGE_DIR: storageDir,
          STORAGE_PROVIDER: "local",
          NODE_ENV: "production",
        },
        stdio: ["ignore", "pipe", "pipe"],
      }
    );
    child.stdout?.on("data", (chunk: Buffer) => {
      output += chunk.toString();
    });
    child.stderr?.on("data", (chunk: Buffer) => {
      output += chunk.toString();
    });

    await waitForServer(baseUrl, child, () => output);

    const unauthorizedCron = await fetch(
      `${baseUrl}/api/internal/cron/church-regime`
    );
    assert.equal(unauthorizedCron.status, 401);

    const stateChangingRoutes = [
      ["/api/auth/login", { email: "nobody@example.test", password: "x" }],
      ["/api/auth/logout", {}],
      ["/api/auth/password-reset/request", { email: "nobody@example.test" }],
      ["/api/auth/password-reset/complete", { token: "x", password: "x" }],
      ["/api/leadership/handover/initiate", {}],
      ["/api/leadership/handover/invalid-id/confirm", {}],
    ] as const;

    for (const [route, body] of stateChangingRoutes) {
      for (const origin of [undefined, "https://attacker.example"]) {
        const headers = new Headers({
          "content-type": "application/json",
        });
        if (origin) headers.set("origin", origin);

        const response = await fetch(`${baseUrl}${route}`, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
        });

        assert.equal(
          response.status,
          403,
          `${route} must reject ${origin ?? "missing"} Origin`
        );
      }
    }

    const downloadUrl = createProtectedDownloadUrl(storageKey, {
      documentId,
      versionId: documentVersionId,
      downloadFileName: "phase4-report.pdf",
    });
    const adminDownload = await fetch(`${baseUrl}${downloadUrl}`, {
      headers: { cookie: `uoksda_session=${adminToken}` },
    });
    assert.equal(adminDownload.status, 200);
    assert.equal(
      Buffer.from(await adminDownload.arrayBuffer()).toString(),
      "%PDF-test"
    );

    const anonymousDownload = await fetch(`${baseUrl}${downloadUrl}`);
    assert.equal(anonymousDownload.status, 401);

    const unauthorizedDownload = await fetch(`${baseUrl}${downloadUrl}`, {
      headers: { cookie: `uoksda_session=${actorToken}` },
    });
    assert.equal(unauthorizedDownload.status, 403);

    await prisma.documentAccessGrant.create({
      data: {
        documentId,
        userId: actor.id,
        accessLevel: "DOWNLOAD",
      },
    });
    const grantedDownload = await fetch(`${baseUrl}${downloadUrl}`, {
      headers: { cookie: `uoksda_session=${actorToken}` },
    });
    assert.equal(grantedDownload.status, 200);
    await grantedDownload.body?.cancel();

    const changedDocumentLink = new URL(downloadUrl, baseUrl);
    changedDocumentLink.searchParams.set("documentId", "other-document");
    const tamperedDownload = await fetch(changedDocumentLink, {
      headers: { cookie: `uoksda_session=${adminToken}` },
    });
    assert.equal(tamperedDownload.status, 403);

    const concurrentCronResults = await Promise.all(
      Array.from({ length: 6 }, async () => {
        const response = await fetch(
          `${baseUrl}/api/internal/cron/church-regime`,
          {
            headers: { authorization: `Bearer ${cronSecret}` },
          }
        );
        assert.equal(response.status, 200);
        return response.json() as Promise<{
          success: boolean;
          result: { transitioned: number };
        }>;
      })
    );

    assert.ok(concurrentCronResults.every((result) => result.success));
    assert.equal(
      concurrentCronResults.reduce(
        (total, result) => total + result.result.transitioned,
        0
      ),
      1
    );

    const repeatedCron = await fetch(
      `${baseUrl}/api/internal/cron/church-regime`,
      {
        headers: { authorization: `Bearer ${cronSecret}` },
      }
    );
    assert.equal(repeatedCron.status, 200);
    const repeatedResult = (await repeatedCron.json()) as {
      result: { transitioned: number };
    };
    assert.equal(repeatedResult.result.transitioned, 0);

    const updatedRegime = await prisma.churchRegime.findUnique({
      where: { id: regime.id },
    });
    assert.equal(updatedRegime?.status, "TRANSITION_ELIGIBLE");

    console.log(
      "Phase 4 HTTP verification passed: document download auth/grants, cron auth and concurrency, and 12 Origin rejection cases."
    );
  } finally {
    if (child && child.exitCode === null) {
      child.kill();
      await once(child, "exit");
    }

    if (regimeId) {
      await prisma.auditLog.deleteMany({
        where: { entityId: regimeId },
      });
      await prisma.churchRegime.deleteMany({
        where: { id: regimeId },
      });
    }
    if (documentId) {
      await prisma.documentAccessGrant.deleteMany({
        where: { documentId },
      });
      await prisma.document.update({
        where: { id: documentId },
        data: { currentVersionId: null },
      }).catch(() => undefined);
      await prisma.documentVersion.deleteMany({
        where: { documentId },
      });
      await prisma.document.deleteMany({
        where: { id: documentId },
      });
    }
    if (testSessionHashes.length) {
      await prisma.session.deleteMany({
        where: { tokenHash: { in: testSessionHashes } },
      });
    }
    if (actorId) {
      await prisma.leadershipAppointment.deleteMany({
        where: { userId: actorId },
      });
      await prisma.user.deleteMany({
        where: { id: actorId },
      });
    }
    await prisma.$disconnect();
    await rm(storageDir, { recursive: true, force: true });
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
