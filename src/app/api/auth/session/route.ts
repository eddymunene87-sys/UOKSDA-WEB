
import { connection } from "next/server";

import { getSessionCookie } from "@/lib/auth/session-cookie";
import { sessionService } from "@/server/services/session.service";
import { successResponse } from "@/server/http/api-response";

export async function GET() {
  // This endpoint depends on the incoming request's cookies.
  // Prevent it from being evaluated during prerendering.
  await connection();

  try {
    const token = await getSessionCookie();

    if (!token) {
      return Response.json(
        { success: false, message: "Not authenticated." },
        { status: 401 }
      );
    }

    const session = await sessionService.validateSession(token);

    if (!session) {
      return Response.json(
        {
          success: false,
          message: "Session expired or invalid.",
        },
        { status: 401 }
      );
    }

    return successResponse({
      user: session.user,
      expiresAt: session.expiresAt,
    });
  } catch (error) {
    console.error("Session validation error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to validate session.",
      },
      { status: 500 }
    );
  }
}
