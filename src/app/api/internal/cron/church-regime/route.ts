import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";
import { processChurchRegimeLifecycle } from "@/server/services/church-regime.service";

function isAuthorizedCronRequest(request: Request): boolean {
  const secret = process.env.CRON_SECRET;

  // Require a strong, randomly generated secret.
  if (!secret || secret.length < 32) {
    return false;
  }

  const authorization = request.headers.get("authorization") ?? "";
  const prefix = "Bearer ";

  if (!authorization.startsWith(prefix)) {
    return false;
  }

  const providedSecret = authorization.slice(prefix.length);

  if (!providedSecret) {
    return false;
  }

  // Hash both values to ensure fixed-length timing-safe comparison.
  const expectedHash = createHash("sha256")
    .update(secret, "utf8")
    .digest();

  const providedHash = createHash("sha256")
    .update(providedSecret, "utf8")
    .digest();

  return timingSafeEqual(expectedHash, providedHash);
}

export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return Response.json(
      { success: false, message: "Unauthorized." },
      {
        status: 401,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }

  try {
    const result = await processChurchRegimeLifecycle();

    return Response.json(
      {
        success: true,
        message: "Church regime lifecycle processing completed.",
        result,
        processedAt: new Date().toISOString(),
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Church regime lifecycle processing failed:", error);

    return Response.json(
      {
        success: false,
        message: "Church regime lifecycle processing failed.",
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }
}