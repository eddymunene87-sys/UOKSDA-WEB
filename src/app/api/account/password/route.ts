import { getCurrentSession } from "@/lib/auth/current-session";
import { getClientIp } from "@/lib/security/client-ip";
import { isSameOriginRequest } from "@/lib/security/request-security";
import { handleApiError } from "@/server/errors/api-error-handler";
import { successResponse } from "@/server/http/api-response";
import { readJsonBody } from "@/server/http/api-request";
import { personalAccountService } from "@/server/services/personal-account.service";
import { changePasswordSchema } from "@/server/validations/user-management.schema";

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      return Response.json(
        {
          success: false,
          error: {
            code: "INVALID_REQUEST_ORIGIN",
            message: "Invalid request origin.",
          },
        },
        { status: 403 }
      );
    }

    const session = await getCurrentSession();
    if (!session) {
      return Response.json(
        {
          success: false,
          error: {
            code: "AUTHENTICATION_REQUIRED",
            message: "Authentication is required.",
          },
        },
        { status: 401 }
      );
    }

    const input = changePasswordSchema.parse(await readJsonBody(request));
    const result = await personalAccountService.changePassword(
      session.user.id,
      session.id,
      input,
      {
        ipAddress: getClientIp(request),
        userAgent: request.headers.get("user-agent") ?? undefined,
      }
    );

    return successResponse(
      result,
      "Password changed; other active sessions were signed out."
    );
  } catch (error) {
    return handleApiError(error);
  }
}
