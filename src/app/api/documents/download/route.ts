
import "server-only";

import { connection } from "next/server";

import { getCurrentSession } from "@/lib/auth/current-session";
import { authorizePortalAccess } from "@/server/services/authorization.service";
import { documentService } from "@/server/services/document.service";
import { documentRepository } from "@/server/repositories/document.repository";
import { DocumentAccessLevel } from "../../../../../generated/prisma/client";
import { getStorageProvider } from "@/server/storage/storage-provider.factory";
import { verifyProtectedDownloadSignature } from "@/server/storage/download-link";

export const GET = async (request: Request) => {
  await connection();

  try {
    const session = await getCurrentSession();

    if (!session) {
      return Response.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const authorization = await authorizePortalAccess(
      session.user.id
    );

    if (!authorization.allowed || authorization.transitionOnly) {
      return Response.json(
        { error: "You are not authorized to access portal documents." },
        { status: 403 }
      );
    }

    const url = new URL(request.url);

    const storageKey = url.searchParams.get("key");
    const expires = Number(url.searchParams.get("expires"));
    const filename = url.searchParams.get("filename");
    const signature = url.searchParams.get("signature");
    const documentId = url.searchParams.get("documentId");
    const versionId = url.searchParams.get("versionId");

    if (
      !storageKey ||
      !filename ||
      !signature ||
      !documentId ||
      !versionId ||
      !Number.isSafeInteger(expires)
    ) {
      return Response.json(
        { error: "Invalid download link." },
        { status: 400 }
      );
    }

    const isValid = verifyProtectedDownloadSignature({
      storageKey,
      expiresAt: expires,
      downloadFileName: filename,
      documentId,
      versionId,
      signature,
    });

    if (!isValid) {
      return Response.json(
        { error: "Download link is invalid or expired." },
        { status: 403 }
      );
    }

    const document = await documentRepository.findById(documentId);

    if (
      !document ||
      !document.currentVersion ||
      document.currentVersion.id !== versionId ||
      document.currentVersion.storageKey !== storageKey
    ) {
      return Response.json(
        { error: "Download link does not match an active document." },
        { status: 403 }
      );
    }

    const canDownload = await documentService.canAccessDocument(
      documentId,
      {
        id: session.user.id,
        role: session.user.role,
      },
      DocumentAccessLevel.DOWNLOAD
    );

    if (!canDownload) {
      return Response.json(
        { error: "You are not authorized to download this document." },
        { status: 403 }
      );
    }

    const storedObject = await getStorageProvider().downloadObject(
      storageKey
    );

    return new Response(storedObject.body, {
      status: 200,
      headers: {
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Type": "application/octet-stream",
        ...(storedObject.contentLength
          ? { "Content-Length": String(storedObject.contentLength) }
          : {}),
      },
    });
  } catch (error) {
    console.error("Document download failed:", error);

    return Response.json(
      { error: "Unable to retrieve the requested document." },
      { status: 500 }
    );
  }
};
