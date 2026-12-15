import "server-only";

import { getCurrentSession } from "@/lib/auth/current-session";
import { isSameOriginRequest } from "@/lib/security/request-security";
import { authorizePortalAccess } from "@/server/services/authorization.service";

type AdminAccessResult =
  | {
      session: NonNullable<Awaited<ReturnType<typeof getCurrentSession>>>;
      response?: never;
    }
  | {
      session?: never;
      response: Response;
    };

export async function requireSystemAdministrator(
  request: Request,
  requireSameOrigin = false
): Promise<AdminAccessResult> {
  if (requireSameOrigin && !isSameOriginRequest(request)) {
    return {
      response: Response.json(
        {
          success: false,
          error: {
            code: "INVALID_REQUEST_ORIGIN",
            message: "Invalid request origin.",
          },
        },
        { status: 403 }
      ),
    };
  }

  const session = await getCurrentSession();

  if (!session) {
    return {
      response: Response.json(
        {
          success: false,
          error: {
            code: "AUTHENTICATION_REQUIRED",
            message: "Authentication is required.",
          },
        },
        { status: 401 }
      ),
    };
  }

  const authorization = await authorizePortalAccess(session.user.id);

  if (
    !authorization.allowed ||
    !authorization.isSystemAdministrator ||
    authorization.transitionOnly
  ) {
    return {
      response: Response.json(
        {
          success: false,
          error: {
            code: "SYSTEM_ADMINISTRATOR_REQUIRED",
            message: "System Administrator access is required.",
          },
        },
        { status: 403 }
      ),
    };
  }

  return { session };
}
