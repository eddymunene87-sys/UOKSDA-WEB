-- RenameForeignKey
ALTER TABLE "Document" RENAME CONSTRAINT "Document_currentVersionId_fkey" TO "Document_id_currentVersionId_fkey";
