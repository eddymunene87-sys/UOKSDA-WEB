import { getClientIp } from "@/lib/security/client-ip";
import { handleApiError } from "@/server/errors/api-error-handler";
import { successResponse } from "@/server/http/api-response";
import { readJsonBody } from "@/server/http/api-request";
import { requireSystemAdministrator } from "@/server/http/require-system-administrator";
import { userManagementService } from "@/server/services/user-management.service";
import {
  updateUserProfileSchema,
  userIdParamsSchema,
} from "@/server/validations/user-management.schema";

type RouteContext = {
  params: Promise<{ userId: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  try {
    const access = await requireSystemAdministrator(request);
    if (access.response) return access.response;

    const params = userIdParamsSchema.parse(await context.params);
    const user = await userManagementService.getUser(
      access.session.user.id,
      params.userId
    );

    return successResponse(user);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const access = await requireSystemAdministrator(request, true);
    if (access.response) return access.response;

    const params = userIdParamsSchema.parse(await context.params);
    const input = updateUserProfileSchema.parse(
      await readJsonBody(request)
    );
    const user = await userManagementService.updateUserProfile(
      access.session.user.id,
      params.userId,
      input,
      {
        ipAddress: getClientIp(request),
        userAgent: request.headers.get("user-agent") ?? undefined,
      }
    );

    return successResponse(user, "User profile updated.");
  } catch (error) {
    return handleApiError(error);
  }
}
