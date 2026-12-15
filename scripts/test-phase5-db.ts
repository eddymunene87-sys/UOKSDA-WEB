import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createServer } from "node:net";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function expectAppError(
  operation: Promise<unknown>,
  code: string
): Promise<void> {
  await assert.rejects(operation, (error: unknown) => {
    return (
      error instanceof Error &&
      "code" in error &&
      error.code === code
    );
  });
}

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
      const response = await fetch(`${baseUrl}/api/health/database`, {
        signal: AbortSignal.timeout(2_000),
      });
      if (response.ok) return;
      await new Promise((resolveWait) => setTimeout(resolveWait, 300));
    } catch {
      await new Promise((resolveWait) => setTimeout(resolveWait, 300));
    }
  }

  throw new Error(`Next server did not become ready.\n${getOutput()}`);
}

async function main() {
  const baseUrl = process.env.DATABASE_URL;
  if (!baseUrl) throw new Error("DATABASE_URL is required.");

  const databaseName = `uoksda_phase5_${randomBytes(8).toString("hex")}`;
  const databaseUrl = new URL(baseUrl);
  databaseUrl.pathname = `/${databaseName}`;
  const adminClient = new pg.Client({
    connectionString: baseUrl,
    connectionTimeoutMillis: 5000,
  });
  let createdDatabase = false;
  let prisma: typeof import("../src/lib/db/prisma").prisma | undefined;
  let server: ChildProcess | undefined;
  let serverOutput = "";

  try {
    await adminClient.connect();
    const existing = await adminClient.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [databaseName]
    );
    assert.equal(existing.rowCount, 0, "Test database name must be unused.");
    await adminClient.query(`CREATE DATABASE "${databaseName}"`);
    createdDatabase = true;

    process.env.DATABASE_URL = databaseUrl.toString();
    const migration = spawnSync(
      process.execPath,
      [resolve("node_modules/prisma/build/index.js"), "migrate", "deploy"],
      { env: process.env, stdio: "inherit" }
    );
    assert.equal(migration.status, 0, "Phase 5 test migrations failed.");

    const [
      db,
      { hashPassword },
      { userManagementService },
      { personalAccountService },
      { sessionService },
      { authService },
      { documentService },
    ] = await Promise.all([
      import("../src/lib/db/prisma"),
      import("../src/server/services/password.service"),
      import("../src/server/services/user-management.service"),
      import("../src/server/services/personal-account.service"),
      import("../src/server/services/session.service"),
      import("../src/server/services/auth.service"),
      import("../src/server/services/document.service"),
    ]);
    prisma = db.prisma;
    const port = await getAvailablePort();
    const baseHttpUrl = `http://localhost:${port}`;

    const adminEmail = `admin-${randomUUID()}@phase5.test`;
    const initialPassword = "Initial secure password 2026!";
    const admin = await prisma.user.create({
      data: {
        fullName: "Phase 5 Test Administrator",
        email: adminEmail,
        passwordHash: await hashPassword(initialPassword),
        role: "SYSTEM_ADMINISTRATOR",
        status: "ACTIVE",
      },
    });
    const actor = {
      ipAddress: "127.0.0.1",
      userAgent: "Phase 5 integration test",
    };

    const user = await userManagementService.createLeadershipAccount(
      admin.id,
      {
        fullName: "Phase 5 Test Leader",
        email: `leader-${randomUUID()}@phase5.test`,
        password: initialPassword,
      },
      actor
    );
    assert.equal(user.role, "LEADERSHIP");
    assert.equal(user.status, "ACTIVE");
    assert.equal("passwordHash" in user, false);

    await assert.rejects(
      userManagementService.createLeadershipAccount(
        admin.id,
        {
          fullName: "Duplicate Account",
          email: user.email,
          password: initialPassword,
        },
        actor
      ),
      (error: unknown) =>
        error instanceof Error &&
        "code" in error &&
        error.code === "P2002"
    );

    const filtered = await userManagementService.listUsers(admin.id, {
      search: user.email.split("@")[0],
      status: "ACTIVE",
      page: 1,
      pageSize: 10,
    });
    assert.equal(filtered.pagination.total, 1);
    assert.equal(filtered.users[0]?.id, user.id);

    await userManagementService.updateUserProfile(
      admin.id,
      user.id,
      { fullName: "Phase 5 Updated Leader" },
      actor
    );
    const originalPasswordRecord = await prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { passwordHash: true },
    });
    const userSession = await sessionService.createSession(user.id);
    const otherSession = await sessionService.createSession(user.id);

    await expectAppError(
      personalAccountService.changePassword(
        user.id,
        userSession.session.id,
        {
          currentPassword: "incorrect current password",
          newPassword: "A different secure password 2026!",
        },
        actor
      ),
      "CURRENT_PASSWORD_INVALID"
    );

    const changedPassword = "A different secure password 2026!";
    const passwordResult = await personalAccountService.changePassword(
      user.id,
      userSession.session.id,
      {
        currentPassword: initialPassword,
        newPassword: changedPassword,
      },
      actor
    );
    assert.equal(passwordResult.otherSessionsRevoked, 1);
    assert.ok(await sessionService.validateSession(userSession.token));
    assert.equal(await sessionService.validateSession(otherSession.token), null);
    await expectAppError(
      sessionService.createSession(
        user.id,
        {},
        { expectedPasswordHash: originalPasswordRecord.passwordHash }
      ),
      "CREDENTIALS_CHANGED_DURING_LOGIN"
    );

    const updatedProfile = await personalAccountService.updateProfile(
      user.id,
      { email: `updated-${randomUUID()}@phase5.test` },
      actor
    );
    assert.ok(
      await authService.login(updatedProfile.email, changedPassword)
    );

    const department = await prisma.department.create({
      data: {
        name: "Phase 5 Test Department",
        slug: `phase5-test-${randomUUID()}`,
      },
    });
    const otherDepartment = await prisma.department.create({
      data: {
        name: "Phase 5 Other Department",
        slug: `phase5-test-${randomUUID()}`,
      },
    });
    const scopedLeader = await userManagementService.createLeadershipAccount(
      admin.id,
      {
        fullName: "Phase 5 Scoped Leader",
        email: `scoped-${randomUUID()}@phase5.test`,
        password: initialPassword,
      },
      actor
    );
    await prisma.leadershipAppointment.create({
      data: {
        userId: scopedLeader.id,
        positionTitle: "HOD",
        scope: "DEPARTMENT",
        status: "ACTIVE",
        startsAt: new Date(Date.now() - 86_400_000),
        termEndsAt: new Date(Date.now() + 86_400_000),
        departmentId: department.id,
        appointedById: admin.id,
      },
    });

    async function createPendingDocument(
      title: string,
      departmentId: string,
      uploaderId: string,
      addActiveVersion: boolean
    ) {
      const document = await prisma!.document.create({
        data: {
          title,
          scope: "DEPARTMENT",
          visibility: "PRIVATE",
          status: "PENDING_APPROVAL",
          uploaderId,
          departmentId,
        },
      });

      if (addActiveVersion) {
        const version = await prisma!.documentVersion.create({
          data: {
            documentId: document.id,
            versionNumber: 1,
            originalFileName: "test.pdf",
            storageKey: `phase5-test/${randomUUID()}.pdf`,
            mimeType: "application/pdf",
            fileSize: BigInt(1),
            uploadedById: uploaderId,
            status: "ACTIVE",
          },
        });
        await prisma!.document.update({
          where: { id: document.id },
          data: { currentVersionId: version.id },
        });
      }
    }

    await createPendingDocument(
      "Phase 5 Matching Approval",
      department.id,
      admin.id,
      true
    );
    await createPendingDocument(
      "Phase 5 Out-of-Scope Approval",
      otherDepartment.id,
      admin.id,
      true
    );
    await createPendingDocument(
      "Phase 5 Own Submission",
      department.id,
      scopedLeader.id,
      true
    );
    await createPendingDocument(
      "Phase 5 Missing Active Version",
      department.id,
      admin.id,
      false
    );
    assert.equal(
      await documentService.getPendingApprovalCountForLeader(scopedLeader.id),
      1
    );

    await expectAppError(
      userManagementService.listUsers(user.id, {
        page: 1,
        pageSize: 10,
      }),
      "SYSTEM_ADMINISTRATOR_REQUIRED"
    );

    await userManagementService.updateUserStatus(
      admin.id,
      user.id,
      { status: "SUSPENDED" },
      actor
    );
    assert.equal(await sessionService.validateSession(userSession.token), null);
    await userManagementService.updateUserStatus(
      admin.id,
      user.id,
      { status: "ACTIVE" },
      actor
    );

    const activeAgainSession = await sessionService.createSession(user.id);
    await userManagementService.updateUserStatus(
      admin.id,
      user.id,
      { status: "DISABLED" },
      actor
    );
    assert.equal(
      await sessionService.validateSession(activeAgainSession.token),
      null
    );
    assert.equal(
      await authService.login(updatedProfile.email, changedPassword),
      null
    );
    await expectAppError(
      sessionService.createSession(user.id),
      "USER_NOT_ACTIVE"
    );
    await expectAppError(
      userManagementService.updateUserStatus(
        admin.id,
        user.id,
        { status: "ACTIVE" },
        actor
      ),
      "DISABLED_ACCOUNT_IS_TERMINAL"
    );

    const auditedActions = await prisma.auditLog.findMany({
      where: {
        entityId: user.id,
        action: {
          in: [
            "USER_ACCOUNT_CREATED",
            "USER_PROFILE_UPDATED",
            "USER_OWN_PROFILE_UPDATED",
            "USER_ACCOUNT_SUSPENDED",
            "USER_ACCOUNT_REACTIVATED",
            "USER_ACCOUNT_DISABLED",
          ],
        },
      },
      select: { action: true, actorId: true },
    });
    assert.deepEqual(
      new Set(auditedActions.map((entry) => entry.action)),
      new Set([
        "USER_ACCOUNT_CREATED",
        "USER_PROFILE_UPDATED",
        "USER_OWN_PROFILE_UPDATED",
        "USER_ACCOUNT_SUSPENDED",
        "USER_ACCOUNT_REACTIVATED",
        "USER_ACCOUNT_DISABLED",
      ])
    );
    assert.ok(auditedActions.every((entry) => entry.actorId));

    const administratorSession = await sessionService.createSession(admin.id);
    const leaderSession = await sessionService.createSession(scopedLeader.id);
    const nextCli = resolve("node_modules/next/dist/bin/next");
    server = spawn(
      process.execPath,
      [
        nextCli,
        "start",
        "--hostname",
        "localhost",
        "--port",
        String(port),
      ],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          DATABASE_URL: databaseUrl.toString(),
          NODE_ENV: "production",
        },
        stdio: ["ignore", "pipe", "pipe"],
      }
    );
    server.stdout?.on("data", (chunk: Buffer) => {
      serverOutput += chunk.toString();
    });
    server.stderr?.on("data", (chunk: Buffer) => {
      serverOutput += chunk.toString();
    });
    await waitForServer(baseHttpUrl, server, () => serverOutput);

    const anonymousAccounts = await fetch(
      `${baseHttpUrl}/api/admin/users`
    );
    assert.equal(anonymousAccounts.status, 401);

    const leaderAccounts = await fetch(`${baseHttpUrl}/api/admin/users`, {
      headers: {
        cookie: `uoksda_session=${leaderSession.token}`,
      },
    });
    assert.equal(leaderAccounts.status, 403);

    const adminHeaders = {
      cookie: `uoksda_session=${administratorSession.token}`,
    };
    const adminAccounts = await fetch(`${baseHttpUrl}/api/admin/users`, {
      headers: adminHeaders,
    });
    assert.equal(adminAccounts.status, 200);
    assert.doesNotMatch(await adminAccounts.text(), /passwordHash/);

    for (const origin of [undefined, "https://attacker.example"]) {
      const headers = new Headers({
        ...adminHeaders,
        "content-type": "application/json",
      });
      if (origin) headers.set("origin", origin);
      const blocked = await fetch(`${baseHttpUrl}/api/admin/users`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          fullName: "Blocked Account",
          email: `blocked-${randomUUID()}@phase5.test`,
          password: initialPassword,
        }),
      });
      assert.equal(blocked.status, 403);
    }

    const origin = baseHttpUrl;
    const createdResponse = await fetch(`${baseHttpUrl}/api/admin/users`, {
      method: "POST",
      headers: {
        ...adminHeaders,
        origin,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        fullName: "Phase 5 HTTP Created Leader",
        email: `http-${randomUUID()}@phase5.test`,
        password: initialPassword,
      }),
    });
    const createdResponseBody = await createdResponse.text();
    assert.equal(
      createdResponse.status,
      201,
      `Account API returned ${createdResponse.status}: ${createdResponseBody}`
    );
    const createdResult = JSON.parse(createdResponseBody) as {
      data: { id: string; role: string; passwordHash?: string };
    };
    assert.equal(createdResult.data.role, "LEADERSHIP");
    assert.equal("passwordHash" in createdResult.data, false);

    const roleInjectionResponse = await fetch(
      `${baseHttpUrl}/api/admin/users`,
      {
        method: "POST",
        headers: {
          ...adminHeaders,
          origin,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          fullName: "Phase 5 Privilege Injection",
          email: `injection-${randomUUID()}@phase5.test`,
          password: initialPassword,
          role: "SYSTEM_ADMINISTRATOR",
        }),
      }
    );
    assert.equal(roleInjectionResponse.status, 400);

    const invalidAccountResponse = await fetch(
      `${baseHttpUrl}/api/admin/users`,
      {
        method: "POST",
        headers: {
          ...adminHeaders,
          origin,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          fullName: "Invalid Account",
          email: `invalid-${randomUUID()}@phase5.test`,
          password: "short",
        }),
      }
    );
    assert.equal(invalidAccountResponse.status, 400);

    const duplicateEmailResponse = await fetch(
      `${baseHttpUrl}/api/admin/users`,
      {
        method: "POST",
        headers: {
          ...adminHeaders,
          origin,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          fullName: "Duplicate HTTP Account",
          email: updatedProfile.email,
          password: initialPassword,
        }),
      }
    );
    assert.equal(duplicateEmailResponse.status, 409);

    const accountDetailsResponse = await fetch(
      `${baseHttpUrl}/api/admin/users/${createdResult.data.id}`,
      { headers: adminHeaders }
    );
    assert.equal(accountDetailsResponse.status, 200);
    assert.doesNotMatch(await accountDetailsResponse.text(), /passwordHash/);

    const leaderStatusChange = await fetch(
      `${baseHttpUrl}/api/admin/users/${createdResult.data.id}/status`,
      {
        method: "PATCH",
        headers: {
          cookie: `uoksda_session=${leaderSession.token}`,
          origin,
          "content-type": "application/json",
        },
        body: JSON.stringify({ status: "DISABLED" }),
      }
    );
    assert.equal(leaderStatusChange.status, 403);

    const leaderManagementPage = await fetch(
      `${baseHttpUrl}/portal/dashboard/users`,
      {
        headers: {
          cookie: `uoksda_session=${leaderSession.token}`,
        },
        redirect: "manual",
      }
    );
    assert.equal(leaderManagementPage.status, 200);
    const deniedPageHtml = await leaderManagementPage.text();
    assert.doesNotMatch(deniedPageHtml, /Create leadership account/);
    assert.doesNotMatch(deniedPageHtml, /Phase 5 Test Administrator/);
    assert.ok(
      deniedPageHtml.includes("Portal access unavailable") ||
        deniedPageHtml.includes("access-denied") ||
        deniedPageHtml.includes("404: This page could not be found.")
    );

    const adminManagementPage = await fetch(
      `${baseHttpUrl}/portal/dashboard/users`,
      { headers: adminHeaders }
    );
    assert.equal(adminManagementPage.status, 200);

    const leaderDashboard = await fetch(
      `${baseHttpUrl}/portal/dashboard`,
      {
        headers: {
          cookie: `uoksda_session=${leaderSession.token}`,
        },
      }
    );
    assert.equal(leaderDashboard.status, 200);
    const dashboardHtml = await leaderDashboard.text();
    assert.match(dashboardHtml, /Phase 5 Test Department/);
    assert.match(dashboardHtml, /Documents awaiting approval/);
    assert.doesNotMatch(dashboardHtml, /Phase 5 Out-of-Scope Approval/);

    if (process.env.PHASE5_BROWSER_TEST === "1") {
      const doneFile = process.env.PHASE5_BROWSER_DONE_FILE;
      if (!doneFile) {
        throw new Error(
          "PHASE5_BROWSER_DONE_FILE is required for browser testing."
        );
      }

      console.log(`Phase 5 browser server: ${baseHttpUrl}`);
      console.log(`Phase 5 browser administrator: ${adminEmail}`);
      console.log(`Phase 5 browser leader: ${scopedLeader.email}`);
      console.log(
        "Complete browser checks, then create the configured done-file signal."
      );

      const deadline = Date.now() + 5 * 60 * 1000;
      while (!existsSync(doneFile)) {
        if (server.exitCode !== null) {
          throw new Error(`Test server exited during browser testing.\n${serverOutput}`);
        }
        if (Date.now() >= deadline) {
          throw new Error("Timed out waiting for browser testing to finish.");
        }
        await new Promise((resolveWait) => setTimeout(resolveWait, 300));
      }
    }

    console.log(
      "Phase 5 database and HTTP workflows passed: account lifecycle, password/session security, audit records, scoped approvals, protected APIs/pages, CSRF, and privilege-escalation checks."
    );
  } finally {
    if (server && server.exitCode === null) {
      server.kill();
      await once(server, "exit");
    }
    if (prisma) await prisma.$disconnect();
    if (createdDatabase) {
      await adminClient.query(`DROP DATABASE "${databaseName}"`);
    }
    await adminClient.end();
  }
}

main().catch((error: unknown) => {
  console.error("Phase 5 database workflows failed:", error);
  process.exitCode = 1;
});
