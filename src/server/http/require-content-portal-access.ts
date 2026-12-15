import { getCurrentSession } from "@/lib/auth/current-session";
import { isSameOriginRequest } from "@/lib/security/request-security";
import { authorizePortalAccess } from "@/server/services/authorization.service";

type ContentPortalAccessResult =
  | {
      session: NonNullable<Awaited<ReturnType<typeof getCurrentSession>>>;
      canReview: boolean;
      response?: never;
    }
  | {
      session?: never;
      canReview?: never;
      response: Response;
    };

export async function requireContentPortalAccess(
  request: Request,
  requireSameOrigin = false
): Promise<ContentPortalAccessResult> {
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

  if (!authorization.allowed || authorization.transitionOnly) {
    return {
      response: Response.json(
        {
          success: false,
          error: {
            code: "ACTIVE_PORTAL_ACCESS_REQUIRED",
            message: "Active leadership portal access is required.",
          },
        },
        { status: 403 }
      ),
    };
  }

  return {
    session,
    canReview:
      authorization.isSystemAdministrator ||
      authorization.appointments.some(
        (appointment) =>
          appointment.scope === "CHURCH" &&
          appointment.positionTitle.trim().toLowerCase() === "first elder"
      ),
  };
}
