import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import dotenv from "dotenv";
import pg from "pg";
import {
  getNairobiGracePeriodEnd,
  nairobiDateAt,
} from "../src/lib/dates/nairobi-date";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function main() {
const baseUrl = process.env.DATABASE_URL;

if (!baseUrl) {
  throw new Error("DATABASE_URL is required.");
}

const testUrl = new URL(baseUrl);
testUrl.pathname = "/uoksda_phase4_test";

const adminClient = new pg.Client({
  connectionString: baseUrl,
  connectionTimeoutMillis: 5000,
});

await adminClient.connect();
try {
  const result = await adminClient.query(
    "SELECT 1 FROM pg_database WHERE datname = $1",
    ["uoksda_phase4_test"]
  );

  if (result.rowCount === 0) {
    await adminClient.query('CREATE DATABASE "uoksda_phase4_test"');
  }
} finally {
  await adminClient.end();
}

process.env.DATABASE_URL = testUrl.toString();

const migration = spawnSync(
  process.execPath,
  [resolve("node_modules/prisma/build/index.js"), "migrate", "deploy"],
  {
    env: process.env,
    stdio: "inherit",
  }
);

assert.equal(
  migration.status,
  0,
  "Phase 4 test database migrations failed."
);

const [
  { prisma },
  { processChurchRegimeLifecycle },
  {
    initiateFirstElderHandover,
    confirmFirstElderHandover,
  },
  { authorizePortalAccess },
  { documentService },
  { sessionService },
  generated,
] = await Promise.all([
  import("../src/lib/db/prisma"),
  import("../src/server/services/church-regime.service"),
  import("../src/server/services/first-elder-handover.service"),
  import("../src/server/services/authorization.service"),
  import("../src/server/services/document.service"),
  import("../src/server/services/session.service"),
  import("../generated/prisma/client"),
]);

try {
  const fixture = await prisma.$transaction(async (tx) => {
    await tx.auditLog.deleteMany({});
    await tx.session.deleteMany({});
    await tx.firstElderHandover.deleteMany();
    await tx.documentAccessGrant.deleteMany({
      where: {
        document: { title: { startsWith: "Phase 4 Test" } },
      },
    });
    await tx.document.updateMany({
      where: { title: { startsWith: "Phase 4 Test" } },
      data: { currentVersionId: null },
    });
    await tx.documentVersion.deleteMany({
      where: {
        document: { title: { startsWith: "Phase 4 Test" } },
      },
    });
    await tx.document.deleteMany({
      where: { title: { startsWith: "Phase 4 Test" } },
    });
    await tx.leadershipAppointment.deleteMany({});
    await tx.churchRegime.deleteMany({
      where: { name: { startsWith: "Phase 4 Test" } },
    });
    await tx.user.deleteMany({
      where: { email: { endsWith: "@phase4.test" } },
    });
    await tx.docket.deleteMany({
      where: { slug: { startsWith: "phase4-test-" } },
    });
    await tx.ministry.deleteMany({
      where: { slug: { startsWith: "phase4-test-" } },
    });
    await tx.department.deleteMany({
      where: { slug: { startsWith: "phase4-test-" } },
    });

    const administrator = await tx.user.create({
      data: {
        fullName: "Phase 4 Test Administrator",
        email: "administrator@phase4.test",
        passwordHash: "phase4-test-only",
        role: "SYSTEM_ADMINISTRATOR",
        status: "ACTIVE",
      },
    });

    const outgoing = await tx.user.create({
      data: {
        fullName: "Phase 4 Test Outgoing First Elder",
        email: "outgoing@phase4.test",
        passwordHash: "phase4-test-only",
        role: "LEADERSHIP",
        status: "ACTIVE",
      },
    });

    const incoming = await tx.user.create({
      data: {
        fullName: "Phase 4 Test Incoming First Elder",
        email: "incoming@phase4.test",
        passwordHash: "phase4-test-only",
        role: "LEADERSHIP",
        status: "ACTIVE",
      },
    });

    const startsAt = new Date("2026-01-01T00:00:00.000Z");
    const endsAt = new Date("2026-12-14T20:59:59.999Z");
    const gracePeriodEndsAt = new Date("2026-12-14T20:59:59.999Z");

    const regime = await tx.churchRegime.create({
      data: {
        name: "Phase 4 Test Regime",
        startsAt,
        endsAt,
        gracePeriodEndsAt,
        status: "GRACE_PERIOD",
        createdById: administrator.id,
      },
    });
    const boundaryRegime = await tx.churchRegime.create({
      data: {
        name: "Phase 4 Test Nairobi Boundary Regime",
        startsAt: new Date("2026-11-01T21:00:00.000Z"),
        endsAt: new Date("2026-12-07T20:59:59.999Z"),
        gracePeriodEndsAt: new Date("2026-12-14T20:59:59.999Z"),
        status: "GRACE_PERIOD",
        createdById: administrator.id,
      },
    });
    const plannedRegime = await tx.churchRegime.create({
      data: {
        name: "Phase 4 Test Planned Lifecycle Regime",
        startsAt: nairobiDateAt(2026, 11, 1),
        endsAt: nairobiDateAt(2026, 11, 10, true),
        gracePeriodEndsAt: getNairobiGracePeriodEnd(
          nairobiDateAt(2026, 11, 10, true)
        ),
        status: "PLANNED",
        createdById: administrator.id,
      },
    });

    const outgoingAppointment = await tx.leadershipAppointment.create({
      data: {
        userId: outgoing.id,
        positionTitle: "Phase 4 Test First Elder",
        scope: "CHURCH",
        status: "ACTIVE",
        startsAt,
        termEndsAt: endsAt,
        gracePeriodEndsAt,
        regimeId: regime.id,
        appointedById: administrator.id,
      },
    });

    // Service matching requires the exact position title "First Elder".
    await tx.leadershipAppointment.update({
      where: { id: outgoingAppointment.id },
      data: { positionTitle: "First Elder" },
    });

    const incomingAppointment = await tx.leadershipAppointment.create({
      data: {
        userId: incoming.id,
        positionTitle: "First Elder",
        scope: "CHURCH",
        status: "PENDING",
        startsAt: new Date("2026-12-01T21:00:00.000Z"),
        termEndsAt: new Date("2027-12-31T20:59:59.999Z"),
        regimeId: regime.id,
        appointedById: administrator.id,
      },
    });

    const department = await tx.department.create({
      data: {
        name: "Phase 4 Test Department",
        slug: "phase4-test-department",
      },
    });
    const ministry = await tx.ministry.create({
      data: {
        name: "Phase 4 Test Ministry",
        slug: "phase4-test-ministry",
      },
    });
    const docket = await tx.docket.create({
      data: {
        name: "Phase 4 Test Docket",
        slug: "phase4-test-docket",
      },
    });

    const departmentUser = await tx.user.create({
      data: {
        fullName: "Phase 4 Test Department Leader",
        email: "department@phase4.test",
        passwordHash: "phase4-test-only",
        role: "LEADERSHIP",
        status: "ACTIVE",
      },
    });
    const ministryUser = await tx.user.create({
      data: {
        fullName: "Phase 4 Test Ministry Leader",
        email: "ministry@phase4.test",
        passwordHash: "phase4-test-only",
        role: "LEADERSHIP",
        status: "ACTIVE",
      },
    });
    const docketUser = await tx.user.create({
      data: {
        fullName: "Phase 4 Test Docket Leader",
        email: "docket@phase4.test",
        passwordHash: "phase4-test-only",
        role: "LEADERSHIP",
        status: "ACTIVE",
      },
    });

    const scopeUsers = {
      department: departmentUser,
      ministry: ministryUser,
      docket: docketUser,
    };
    const scopeEntities = {
      department,
      ministry,
      docket,
    };
    const scopeDocumentIds: Record<string, string> = {};

    for (const scopeName of ["department", "ministry", "docket"] as const) {
      const scopeUser = scopeUsers[scopeName];
      const scopeEntity = scopeEntities[scopeName];
      const positionTitle =
        scopeName === "department"
          ? "HOD"
          : scopeName === "ministry"
            ? "Ministry Head"
            : "Docket Leader";

      await tx.leadershipAppointment.create({
        data: {
          userId: scopeUser.id,
          positionTitle,
          scope: scopeName.toUpperCase() as "DEPARTMENT" | "MINISTRY" | "DOCKET",
          status: "ACTIVE",
          startsAt: new Date("2026-01-01T00:00:00.000Z"),
          termEndsAt: new Date("2027-12-31T20:59:59.999Z"),
          departmentId: scopeName === "department" ? scopeEntity.id : null,
          ministryId: scopeName === "ministry" ? scopeEntity.id : null,
          docketId: scopeName === "docket" ? scopeEntity.id : null,
          appointedById: administrator.id,
        },
      });

      const document = await tx.document.create({
        data: {
          title: `Phase 4 Test ${scopeName} document`,
          scope: scopeName.toUpperCase() as "DEPARTMENT" | "MINISTRY" | "DOCKET",
          visibility: "PRIVATE",
          status: "APPROVED",
          uploaderId: administrator.id,
          departmentId: scopeName === "department" ? scopeEntity.id : null,
          ministryId: scopeName === "ministry" ? scopeEntity.id : null,
          docketId: scopeName === "docket" ? scopeEntity.id : null,
        },
      });
      const version = await tx.documentVersion.create({
        data: {
          documentId: document.id,
          versionNumber: 1,
          originalFileName: `${scopeName}.pdf`,
          storageKey: `documents/phase4-test/${scopeName}.pdf`,
          mimeType: "application/pdf",
          fileSize: BigInt(1),
          uploadedById: administrator.id,
        },
      });
      await tx.document.update({
        where: { id: document.id },
        data: { currentVersionId: version.id },
      });
      scopeDocumentIds[scopeName] = document.id;
    }

    await tx.session.create({
      data: {
        tokenHash: "phase4-test-outgoing-session",
        userId: outgoing.id,
        expiresAt: new Date("2027-12-31T20:59:59.999Z"),
      },
    });

    return {
      administrator,
      outgoing,
      incoming,
      regime,
      boundaryRegime,
      plannedRegime,
      outgoingAppointment,
      incomingAppointment,
      department,
      ministry,
      docket,
      departmentUser,
      ministryUser,
      docketUser,
      scopeDocumentIds,
    };
  }, { timeout: 30_000 });

  await assert.rejects(
    prisma.user.create({
      data: {
        fullName: "Phase 4 Test Duplicate Administrator",
        email: "duplicate-administrator@phase4.test",
        passwordHash: "phase4-test-only",
        role: "SYSTEM_ADMINISTRATOR",
        status: "ACTIVE",
      },
    }),
    "Database must enforce the single-System-Administrator invariant."
  );

  const outgoingSession = await sessionService.createSession(
    fixture.outgoing.id
  );
  assert.ok(await sessionService.validateSession(outgoingSession.token));

  const expiringSession = await sessionService.createSession(
    fixture.incoming.id
  );
  await prisma.session.update({
    where: { id: expiringSession.session.id },
    data: { expiresAt: new Date(Date.now() - 1) },
  });
  assert.equal(
    await sessionService.validateSession(expiringSession.token),
    null
  );

  const lifecycleNow = new Date("2026-12-16T21:00:00.001Z");
  const plannedStart = nairobiDateAt(2026, 11, 1);
  const plannedEnd = nairobiDateAt(2026, 11, 10, true);
  const plannedGraceEnd = getNairobiGracePeriodEnd(plannedEnd);

  await processChurchRegimeLifecycle(
    new Date(plannedStart.getTime() - 1)
  );
  let plannedStatus = await prisma.churchRegime.findUnique({
    where: { id: fixture.plannedRegime.id },
  });
  assert.equal(plannedStatus?.status, "PLANNED");

  await processChurchRegimeLifecycle(plannedStart);
  plannedStatus = await prisma.churchRegime.findUnique({
    where: { id: fixture.plannedRegime.id },
  });
  assert.equal(plannedStatus?.status, "ACTIVE");

  await processChurchRegimeLifecycle(
    new Date(plannedEnd.getTime() + 1)
  );
  plannedStatus = await prisma.churchRegime.findUnique({
    where: { id: fixture.plannedRegime.id },
  });
  assert.equal(plannedStatus?.status, "GRACE_PERIOD");

  await processChurchRegimeLifecycle(plannedGraceEnd);
  plannedStatus = await prisma.churchRegime.findUnique({
    where: { id: fixture.plannedRegime.id },
  });
  assert.equal(plannedStatus?.status, "GRACE_PERIOD");

  await processChurchRegimeLifecycle(
    new Date(plannedGraceEnd.getTime() + 1)
  );
  plannedStatus = await prisma.churchRegime.findUnique({
    where: { id: fixture.plannedRegime.id },
  });
  assert.equal(plannedStatus?.status, "TRANSITION_ELIGIBLE");

  const graceDeadline = new Date("2026-12-14T20:59:59.999Z");
  assert.equal(
    getNairobiGracePeriodEnd(
      new Date("2026-12-07T00:00:00.000Z")
    ).toISOString(),
    graceDeadline.toISOString()
  );
  const atDeadline = await processChurchRegimeLifecycle(graceDeadline);
  assert.equal(atDeadline.transitioned, 0);

  const afterGraceDeadline = new Date(graceDeadline.getTime() + 1);
  const [firstConcurrent, secondConcurrent] = await Promise.all([
    processChurchRegimeLifecycle(afterGraceDeadline),
    processChurchRegimeLifecycle(afterGraceDeadline),
  ]);
  const lifecycleTransitioned =
    firstConcurrent.transitioned + secondConcurrent.transitioned;
  assert.equal(lifecycleTransitioned, 2);

  const repeated = await processChurchRegimeLifecycle(lifecycleNow);
  assert.equal(repeated.transitioned, 0);
  const boundaryAfter = await prisma.churchRegime.findUnique({
    where: { id: fixture.boundaryRegime.id },
  });
  assert.equal(boundaryAfter?.status, "TRANSITION_ELIGIBLE");
  assert.equal(
    await prisma.auditLog.count({
      where: {
        action: "CHURCH_REGIME_STATUS_CHANGED",
        entityId: fixture.plannedRegime.id,
      },
    }),
    3
  );
  assert.equal(
    await prisma.auditLog.count({
      where: {
        action: "CHURCH_REGIME_STATUS_CHANGED",
        entityId: { in: [fixture.regime.id, fixture.boundaryRegime.id] },
      },
    }),
    2
  );

  const outgoingAccess = await authorizePortalAccess(
    fixture.outgoing.id
  );
  assert.equal(outgoingAccess.allowed, true, "Outgoing First Elder must have transition access.");
  assert.equal(outgoingAccess.transitionOnly, true, "Outgoing First Elder must be transition-only.");

  const administratorAccess = await authorizePortalAccess(
    fixture.administrator.id
  );
  assert.equal(administratorAccess.allowed, true);
  assert.equal(administratorAccess.isSystemAdministrator, true);

  const unauthorizedAccess = await authorizePortalAccess(
    fixture.incoming.id
  );
  assert.equal(unauthorizedAccess.allowed, false);
  assert.equal(unauthorizedAccess.transitionOnly, false);

  for (const scopeName of ["department", "ministry", "docket"] as const) {
    const userKey =
      scopeName === "department"
        ? fixture.departmentUser
        : scopeName === "ministry"
          ? fixture.ministryUser
          : fixture.docketUser;
    const documentId = fixture.scopeDocumentIds[scopeName];

    await prisma.documentAccessGrant.create({
      data: {
        documentId,
        userId: userKey.id,
        accessLevel: generated.DocumentAccessLevel.DOWNLOAD,
      },
    });

    const allowed = await documentService.canAccessDocument(
      documentId,
      { id: userKey.id, role: generated.UserRole.LEADERSHIP },
      generated.DocumentAccessLevel.DOWNLOAD
    );
    assert.equal(allowed, true);

    const wrongScopeUser =
      scopeName === "department"
        ? fixture.ministryUser
        : fixture.departmentUser;
    const denied = await documentService.canAccessDocument(
      documentId,
      { id: wrongScopeUser.id, role: generated.UserRole.LEADERSHIP },
      generated.DocumentAccessLevel.DOWNLOAD
    );
    assert.equal(denied, false);
  }

  await assert.rejects(
    initiateFirstElderHandover({
      regimeId: fixture.regime.id,
      incomingAppointmentId: fixture.incomingAppointment.id,
      actorUserId: fixture.incoming.id,
    }),
    /Only the outgoing First Elder/
  );

  await prisma.leadershipAppointment.update({
    where: { id: fixture.incomingAppointment.id },
    data: {
      startsAt: new Date(Date.now() + 86_400_000),
    },
  });
  await assert.rejects(
    initiateFirstElderHandover({
      regimeId: fixture.regime.id,
      incomingAppointmentId: fixture.incomingAppointment.id,
      actorUserId: fixture.outgoing.id,
    }),
    /incoming First Elder appointment is invalid/
  );
  await prisma.leadershipAppointment.update({
    where: { id: fixture.incomingAppointment.id },
    data: { startsAt: new Date("2026-12-01T21:00:00.000Z") },
  });

  const handover = await initiateFirstElderHandover({
    regimeId: fixture.regime.id,
    incomingAppointmentId: fixture.incomingAppointment.id,
    actorUserId: fixture.outgoing.id,
    notes: "Phase 4 isolated integration test",
  });

  await assert.rejects(
    initiateFirstElderHandover({
      regimeId: fixture.regime.id,
      incomingAppointmentId: fixture.incomingAppointment.id,
      actorUserId: fixture.outgoing.id,
    }),
    /already exists/
  );

  await assert.rejects(
    confirmFirstElderHandover(handover.id, fixture.incoming.id),
    /Only the outgoing First Elder/
  );

  await prisma.leadershipAppointment.update({
    where: { id: fixture.incomingAppointment.id },
    data: { termEndsAt: new Date(Date.now() - 1) },
  });
  await assert.rejects(
    confirmFirstElderHandover(handover.id, fixture.outgoing.id),
    /incoming First Elder appointment is no longer valid/
  );
  await prisma.leadershipAppointment.update({
    where: { id: fixture.incomingAppointment.id },
    data: { termEndsAt: new Date("2027-12-31T20:59:59.999Z") },
  });

  await prisma.$executeRawUnsafe(`
    CREATE OR REPLACE FUNCTION phase4_test_fail_incoming_activation()
    RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      IF OLD."status"::text = 'PENDING'
         AND NEW."status"::text = 'ACTIVE' THEN
        RAISE EXCEPTION 'Phase 4 rollback test failure';
      END IF;
      RETURN NEW;
    END;
    $$
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TRIGGER phase4_test_fail_incoming_activation
    BEFORE UPDATE ON "LeadershipAppointment"
    FOR EACH ROW
    EXECUTE FUNCTION phase4_test_fail_incoming_activation()
  `);
  try {
    await assert.rejects(
      confirmFirstElderHandover(handover.id, fixture.outgoing.id),
      /Phase 4 rollback test failure/
    );
  } finally {
    await prisma.$executeRawUnsafe(`
      DROP TRIGGER IF EXISTS phase4_test_fail_incoming_activation
      ON "LeadershipAppointment"
    `);
    await prisma.$executeRawUnsafe(`
      DROP FUNCTION IF EXISTS phase4_test_fail_incoming_activation()
    `);
  }

  const rolledBackHandover =
    await prisma.firstElderHandover.findUnique({
      where: { id: handover.id },
    });
  const rolledBackAppointments =
    await prisma.leadershipAppointment.findMany({
      where: {
        id: {
          in: [
            fixture.outgoingAppointment.id,
            fixture.incomingAppointment.id,
          ],
        },
      },
    });
  const sessionBeforeConfirmation =
    await prisma.session.findFirst({
      where: { tokenHash: "phase4-test-outgoing-session" },
    });
  assert.equal(rolledBackHandover?.status, "PENDING");
  assert.equal(
    rolledBackAppointments.find(
      (appointment) => appointment.id === fixture.outgoingAppointment.id
    )?.status,
    "ACTIVE"
  );
  assert.equal(
    rolledBackAppointments.find(
      (appointment) => appointment.id === fixture.incomingAppointment.id
    )?.status,
    "PENDING"
  );
  assert.equal(sessionBeforeConfirmation?.revokedAt, null);

  const confirmation = await confirmFirstElderHandover(
    handover.id,
    fixture.outgoing.id
  );

  assert.equal(confirmation.revokedSessions, 2);
  assert.equal(
    await sessionService.validateSession(outgoingSession.token),
    null
  );

  const outgoingAfter = await authorizePortalAccess(
    fixture.outgoing.id
  );
  assert.equal(outgoingAfter.allowed, false);
  assert.equal(outgoingAfter.transitionOnly, false);

  const incomingAfter = await authorizePortalAccess(
    fixture.incoming.id
  );
  assert.equal(incomingAfter.allowed, true);
  assert.equal(incomingAfter.transitionOnly, false);

  const revokedSession = await prisma.session.findFirst({
    where: {
      tokenHash: "phase4-test-outgoing-session",
    },
  });
  assert.ok(revokedSession?.revokedAt);
  assert.equal(
    revokedSession?.revocationReason,
    "FIRST_ELDER_HANDOVER_COMPLETED"
  );

  const completedRegime = await prisma.churchRegime.findUnique({
    where: { id: fixture.regime.id },
  });
  assert.equal(completedRegime?.status, "COMPLETED");
  const handoverAuditActions = await prisma.auditLog.findMany({
    where: {
      actorId: fixture.outgoing.id,
      action: {
        in: [
          "FIRST_ELDER_HANDOVER_CONFIRMED",
          "FIRST_ELDER_APPOINTMENT_COMPLETED",
          "FIRST_ELDER_APPOINTMENT_ACTIVATED",
          "CHURCH_REGIME_COMPLETED",
          "OUTGOING_FIRST_ELDER_SESSIONS_REVOKED",
        ],
      },
    },
    select: { action: true },
  });
  assert.equal(handoverAuditActions.length, 5);

  console.log("Phase 4 isolated database integration tests passed.");
} finally {
  await prisma.$disconnect();
}
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "Phase 4 test failed."
  );
  process.exitCode = 1;
});
