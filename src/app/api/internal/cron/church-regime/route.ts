import "server-only";

import { processChurchRegimeLifecycle } from "@/server/services/church-regime.service";
import { isAuthorizedCronRequest } from "@/lib/security/cron-security";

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