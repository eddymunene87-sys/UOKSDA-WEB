
import "server-only";

import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { connection } from "next/server";

import { getCurrentSession } from "@/lib/auth/current-session";
import { authorizePortalAccess } from "@/server/services/authorization.service";

import {
  getLocalStorageFilePath,
  verifyLocalDownloadSignature,
} from "@/server/storage/local-storage.provider";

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

    if (
      !storageKey ||
      !filename ||
      !signature ||
      !Number.isSafeInteger(expires)
    ) {
      return Response.json(
        { error: "Invalid download link." },
        { status: 400 }
      );
    }

    const isValid = verifyLocalDownloadSignature({
      storageKey,
      expiresAt: expires,
      downloadFileName: filename,
      signature,
    });

    if (!isValid) {
      return Response.json(
        { error: "Download link is invalid or expired." },
        { status: 403 }
      );
    }

    const filePath = getLocalStorageFilePath(storageKey);
    const fileStream = createReadStream(filePath);

    fileStream.on("error", () => {
      fileStream.destroy();
    });

    const webStream = Readable.toWeb(fileStream) as ReadableStream;

    return new Response(webStream, {
      status: 200,
      headers: {
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Type": "application/octet-stream",
      },
    });
  } catch (error) {
    console.error("Document download failed:", error);

    return Response.json(
      { error: "Unable to retrieve the requested document." },
      { status: 404 }
    );
  }
};
