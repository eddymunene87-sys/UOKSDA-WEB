-- CreateEnum
CREATE TYPE "PublicContentType" AS ENUM ('NEWS', 'ANNOUNCEMENT', 'EVENT');

-- CreateEnum
CREATE TYPE "PublicContentStatus" AS ENUM ('PENDING_APPROVAL', 'PUBLISHED', 'REJECTED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "PublicContent" (
    "id" TEXT NOT NULL,
    "type" "PublicContentType" NOT NULL,
    "status" "PublicContentStatus" NOT NULL DEFAULT 'PENDING_APPROVAL',
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "eventStartsAt" TIMESTAMP(3),
    "eventEndsAt" TIMESTAMP(3),
    "eventLocation" TEXT,
    "submitterId" TEXT NOT NULL,
    "reviewerId" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "publishedAt" TIMESTAMP(3),
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublicContent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PublicContent_status_type_publishedAt_idx" ON "PublicContent"("status", "type", "publishedAt");

-- CreateIndex
CREATE INDEX "PublicContent_submitterId_createdAt_idx" ON "PublicContent"("submitterId", "createdAt");

-- CreateIndex
CREATE INDEX "PublicContent_reviewerId_reviewedAt_idx" ON "PublicContent"("reviewerId", "reviewedAt");

-- AddForeignKey
ALTER TABLE "PublicContent" ADD CONSTRAINT "PublicContent_submitterId_fkey" FOREIGN KEY ("submitterId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicContent" ADD CONSTRAINT "PublicContent_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
