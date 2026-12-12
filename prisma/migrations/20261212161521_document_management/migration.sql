-- CreateEnum
CREATE TYPE "DocumentScope" AS ENUM ('CHURCH', 'DEPARTMENT', 'MINISTRY', 'DOCKET');

-- CreateEnum
CREATE TYPE "DocumentVisibility" AS ENUM ('PRIVATE', 'PUBLIC');

-- CreateEnum
CREATE TYPE "DocumentStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'PUBLISHED', 'ARCHIVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "DocumentVersionStatus" AS ENUM ('ACTIVE', 'SUPERSEDED', 'QUARANTINED');

-- CreateEnum
CREATE TYPE "DocumentAccessLevel" AS ENUM ('VIEW', 'DOWNLOAD', 'EDIT', 'MANAGE');

-- CreateTable
CREATE TABLE "Document" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT,
    "scope" "DocumentScope" NOT NULL,
    "visibility" "DocumentVisibility" NOT NULL DEFAULT 'PRIVATE',
    "status" "DocumentStatus" NOT NULL DEFAULT 'DRAFT',
    "uploaderId" TEXT NOT NULL,
    "departmentId" TEXT,
    "ministryId" TEXT,
    "docketId" TEXT,
    "currentVersionId" TEXT,
    "publishedAt" TIMESTAMP(3),
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentVersion" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "originalFileName" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSize" BIGINT NOT NULL,
    "checksum" TEXT,
    "status" "DocumentVersionStatus" NOT NULL DEFAULT 'ACTIVE',
    "uploadedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentAccessGrant" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessLevel" "DocumentAccessLevel" NOT NULL DEFAULT 'VIEW',
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),

    CONSTRAINT "DocumentAccessGrant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Document_currentVersionId_key" ON "Document"("currentVersionId");

-- CreateIndex
CREATE INDEX "Document_scope_status_idx" ON "Document"("scope", "status");

-- CreateIndex
CREATE INDEX "Document_visibility_status_idx" ON "Document"("visibility", "status");

-- CreateIndex
CREATE INDEX "Document_uploaderId_createdAt_idx" ON "Document"("uploaderId", "createdAt");

-- CreateIndex
CREATE INDEX "Document_departmentId_idx" ON "Document"("departmentId");

-- CreateIndex
CREATE INDEX "Document_ministryId_idx" ON "Document"("ministryId");

-- CreateIndex
CREATE INDEX "Document_docketId_idx" ON "Document"("docketId");

-- CreateIndex
CREATE INDEX "Document_createdAt_idx" ON "Document"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentVersion_storageKey_key" ON "DocumentVersion"("storageKey");

-- CreateIndex
CREATE INDEX "DocumentVersion_documentId_status_idx" ON "DocumentVersion"("documentId", "status");

-- CreateIndex
CREATE INDEX "DocumentVersion_uploadedById_createdAt_idx" ON "DocumentVersion"("uploadedById", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentVersion_documentId_versionNumber_key" ON "DocumentVersion"("documentId", "versionNumber");

-- CreateIndex
CREATE INDEX "DocumentAccessGrant_userId_expiresAt_idx" ON "DocumentAccessGrant"("userId", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentAccessGrant_documentId_userId_key" ON "DocumentAccessGrant"("documentId", "userId");

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_uploaderId_fkey" FOREIGN KEY ("uploaderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_ministryId_fkey" FOREIGN KEY ("ministryId") REFERENCES "Ministry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_docketId_fkey" FOREIGN KEY ("docketId") REFERENCES "Docket"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentVersion" ADD CONSTRAINT "DocumentVersion_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentVersion" ADD CONSTRAINT "DocumentVersion_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentAccessGrant" ADD CONSTRAINT "DocumentAccessGrant_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentAccessGrant" ADD CONSTRAINT "DocumentAccessGrant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- --------------------------------------------------
-- DOCUMENT INTEGRITY CONSTRAINTS
-- --------------------------------------------------

-- A document must reference the correct organizational scope.
ALTER TABLE "Document"
ADD CONSTRAINT "Document_scope_integrity_check"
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

-- Document titles cannot be empty.
ALTER TABLE "Document"
ADD CONSTRAINT "Document_title_not_empty_check"
CHECK (length(btrim("title")) > 0);

-- Every version must have a positive version number and file size.
ALTER TABLE "DocumentVersion"
ADD CONSTRAINT "DocumentVersion_positive_values_check"
CHECK (
    "versionNumber" > 0
    AND "fileSize" > 0
);

-- File metadata must contain non-empty values.
ALTER TABLE "DocumentVersion"
ADD CONSTRAINT "DocumentVersion_metadata_not_empty_check"
CHECK (
    length(btrim("originalFileName")) > 0
    AND length(btrim("storageKey")) > 0
    AND length(btrim("mimeType")) > 0
);

-- A published document must have a publication timestamp.
ALTER TABLE "Document"
ADD CONSTRAINT "Document_published_timestamp_check"
CHECK (
    "status" <> 'PUBLISHED'
    OR "publishedAt" IS NOT NULL
);

-- An access grant expiry must be later than its grant date.
ALTER TABLE "DocumentAccessGrant"
ADD CONSTRAINT "DocumentAccessGrant_expiry_check"
CHECK (
    "expiresAt" IS NULL
    OR "expiresAt" > "grantedAt"
);

-- --------------------------------------------------
-- CURRENT DOCUMENT VERSION INTEGRITY
-- --------------------------------------------------

-- Required for the composite current-version foreign key.
CREATE UNIQUE INDEX "DocumentVersion_documentId_id_key"
ON "DocumentVersion"("documentId", "id");

-- A document's selected current version must belong to that document.
ALTER TABLE "Document"
ADD CONSTRAINT "Document_currentVersionId_fkey"
FOREIGN KEY ("id", "currentVersionId")
REFERENCES "DocumentVersion"("documentId", "id")
ON DELETE RESTRICT
ON UPDATE CASCADE;
