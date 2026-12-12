-- CreateEnum
CREATE TYPE "RegimeStatus" AS ENUM ('PLANNED', 'ACTIVE', 'GRACE_PERIOD', 'TRANSITION_ELIGIBLE', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "HandoverStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED');

-- AlterTable
ALTER TABLE "LeadershipAppointment" ADD COLUMN     "regimeId" TEXT;

-- CreateTable
CREATE TABLE "ChurchRegime" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "gracePeriodEndsAt" TIMESTAMP(3) NOT NULL,
    "status" "RegimeStatus" NOT NULL DEFAULT 'PLANNED',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChurchRegime_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FirstElderHandover" (
    "id" TEXT NOT NULL,
    "regimeId" TEXT NOT NULL,
    "outgoingAppointmentId" TEXT NOT NULL,
    "incomingAppointmentId" TEXT NOT NULL,
    "initiatedById" TEXT NOT NULL,
    "confirmedById" TEXT,
    "status" "HandoverStatus" NOT NULL DEFAULT 'PENDING',
    "initiatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FirstElderHandover_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ChurchRegime_status_endsAt_idx" ON "ChurchRegime"("status", "endsAt");

-- CreateIndex
CREATE INDEX "ChurchRegime_startsAt_endsAt_idx" ON "ChurchRegime"("startsAt", "endsAt");

-- CreateIndex
CREATE UNIQUE INDEX "FirstElderHandover_regimeId_key" ON "FirstElderHandover"("regimeId");

-- CreateIndex
CREATE UNIQUE INDEX "FirstElderHandover_outgoingAppointmentId_key" ON "FirstElderHandover"("outgoingAppointmentId");

-- CreateIndex
CREATE UNIQUE INDEX "FirstElderHandover_incomingAppointmentId_key" ON "FirstElderHandover"("incomingAppointmentId");

-- CreateIndex
CREATE INDEX "FirstElderHandover_status_initiatedAt_idx" ON "FirstElderHandover"("status", "initiatedAt");

-- CreateIndex
CREATE INDEX "FirstElderHandover_confirmedById_idx" ON "FirstElderHandover"("confirmedById");

-- CreateIndex
CREATE INDEX "LeadershipAppointment_regimeId_status_idx" ON "LeadershipAppointment"("regimeId", "status");

-- AddForeignKey
ALTER TABLE "LeadershipAppointment" ADD CONSTRAINT "LeadershipAppointment_regimeId_fkey" FOREIGN KEY ("regimeId") REFERENCES "ChurchRegime"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChurchRegime" ADD CONSTRAINT "ChurchRegime_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FirstElderHandover" ADD CONSTRAINT "FirstElderHandover_regimeId_fkey" FOREIGN KEY ("regimeId") REFERENCES "ChurchRegime"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FirstElderHandover" ADD CONSTRAINT "FirstElderHandover_outgoingAppointmentId_fkey" FOREIGN KEY ("outgoingAppointmentId") REFERENCES "LeadershipAppointment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FirstElderHandover" ADD CONSTRAINT "FirstElderHandover_incomingAppointmentId_fkey" FOREIGN KEY ("incomingAppointmentId") REFERENCES "LeadershipAppointment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FirstElderHandover" ADD CONSTRAINT "FirstElderHandover_initiatedById_fkey" FOREIGN KEY ("initiatedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FirstElderHandover" ADD CONSTRAINT "FirstElderHandover_confirmedById_fkey" FOREIGN KEY ("confirmedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- --------------------------------------------------
-- CHURCH REGIME INTEGRITY
-- --------------------------------------------------

-- A regime must end after it starts.
ALTER TABLE "ChurchRegime"
ADD CONSTRAINT "church_regime_valid_date_range"
CHECK ("startsAt" < "endsAt");

-- The grace period cannot end before the regime.
ALTER TABLE "ChurchRegime"
ADD CONSTRAINT "church_regime_valid_grace_period"
CHECK ("gracePeriodEndsAt" >= "endsAt");


-- --------------------------------------------------
-- FIRST ELDER HANDOVER INTEGRITY
-- --------------------------------------------------

-- Outgoing and incoming appointments must differ.
ALTER TABLE "FirstElderHandover"
ADD CONSTRAINT "handover_distinct_appointments"
CHECK ("outgoingAppointmentId" <> "incomingAppointmentId");

-- A confirmed handover must have a confirmation date
-- and a confirming user.
ALTER TABLE "FirstElderHandover"
ADD CONSTRAINT "handover_confirmation_integrity"
CHECK (
  (
    "status" = 'CONFIRMED'
    AND "confirmedAt" IS NOT NULL
    AND "confirmedById" IS NOT NULL
  )
  OR
  (
    "status" <> 'CONFIRMED'
    AND "confirmedAt" IS NULL
    AND "confirmedById" IS NULL
  )
);