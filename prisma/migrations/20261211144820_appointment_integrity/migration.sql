-- CreateIndex
CREATE INDEX "LeadershipAppointment_status_termEndsAt_idx" ON "LeadershipAppointment"("status", "termEndsAt");

-- CreateIndex
CREATE INDEX "LeadershipAppointment_scope_departmentId_status_idx" ON "LeadershipAppointment"("scope", "departmentId", "status");

-- CreateIndex
CREATE INDEX "LeadershipAppointment_scope_ministryId_status_idx" ON "LeadershipAppointment"("scope", "ministryId", "status");

-- CreateIndex
CREATE INDEX "LeadershipAppointment_scope_docketId_status_idx" ON "LeadershipAppointment"("scope", "docketId", "status");


-- --------------------------------------------------
-- LEADERSHIP APPOINTMENT INTEGRITY CONSTRAINTS
-- --------------------------------------------------

-- The appointment must end after it starts.
ALTER TABLE "LeadershipAppointment"
ADD CONSTRAINT "appointment_valid_date_range"
CHECK ("startsAt" < "termEndsAt");

-- A grace period cannot end before the appointment term.
ALTER TABLE "LeadershipAppointment"
ADD CONSTRAINT "appointment_valid_grace_period"
CHECK (
  "gracePeriodEndsAt" IS NULL
  OR "gracePeriodEndsAt" >= "termEndsAt"
);

-- Enforce the relationship required by each appointment scope.
ALTER TABLE "LeadershipAppointment"
ADD CONSTRAINT "appointment_scope_reference_integrity"
CHECK (
  (
    "scope" = 'CHURCH'
    AND "departmentId" IS NULL
    AND "ministryId" IS NULL
    AND "docketId" IS NULL
  )
  OR
  (
    "scope" = 'DEPARTMENT'
    AND "departmentId" IS NOT NULL
    AND "ministryId" IS NULL
    AND "docketId" IS NULL
  )
  OR
  (
    "scope" = 'MINISTRY'
    AND "departmentId" IS NULL
    AND "ministryId" IS NOT NULL
    AND "docketId" IS NULL
  )
  OR
  (
    "scope" = 'DOCKET'
    AND "departmentId" IS NULL
    AND "ministryId" IS NULL
    AND "docketId" IS NOT NULL
  )
);
