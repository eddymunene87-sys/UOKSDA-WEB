import { getClientIp } from "@/lib/security/client-ip";
import { getCurrentSession } from "@/lib/auth/current-session";
import { handleApiError } from "@/server/errors/api-error-handler";
import { isSameOriginRequest } from "@/lib/security/request-security";
import { successResponse } from "@/server/http/api-response";
import { readJsonBody } from "@/server/http/api-request";
import { personalAccountService } from "@/server/services/personal-account.service";
import { updatePersonalProfileSchema } from "@/server/validations/user-management.schema";

export async function PATCH(request: Request) {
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

    const input = updatePersonalProfileSchema.parse(
      await readJsonBody(request)
    );
    const profile = await personalAccountService.updateProfile(
      session.user.id,
      input,
      {
        ipAddress: getClientIp(request),
        userAgent: request.headers.get("user-agent") ?? undefined,
      }
    );

    return successResponse(profile, "Account profile updated.");
  } catch (error) {
    return handleApiError(error);
  }
}
