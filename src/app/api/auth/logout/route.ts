
import { isSameOriginRequest } from "@/lib/security/request-security";
import { getSessionCookie, clearSessionCookie } from "@/lib/auth/session-cookie";
import { sessionService } from "@/server/services/session.service";
import { auditLogService } from "@/server/services/audit-log.service";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return Response.json(
      { success: false, message: "Invalid request origin." },
      { status: 403 }
    );
  }

  try {
    const token = await getSessionCookie();

    if (token) {
      const session = await sessionService.validateSession(token);

      if (session) {
        await sessionService.revokeSession(
          session.id,
          "USER_LOGOUT"
        );

        try {
          await auditLogService.recordActivity({
            actorId: session.user.id,
            action: "LOGOUT",
            entityType: "SESSION",
            entityId: session.id,
            details: {
              reason: "USER_LOGOUT",
            },
          });
        } catch (auditError) {
          console.error("Logout audit failed:", auditError);
        }
      }
    }

    await clearSessionCookie();

    return Response.json({
      success: true,
      message: "Logged out successfully.",
    });
  } catch (error) {
    console.error("Logout failed:", error);

    await clearSessionCookie();

    return Response.json(
      { success: false, message: "Unable to complete logout." },
      { status: 500 }
    );
  }
}
