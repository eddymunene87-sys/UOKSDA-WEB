import { getClientIp } from "@/lib/security/client-ip";
import { createdResponse, successResponse } from "@/server/http/api-response";
import { readJsonBody } from "@/server/http/api-request";
import { handleApiError } from "@/server/errors/api-error-handler";
import { requireSystemAdministrator } from "@/server/http/require-system-administrator";
import { userManagementService } from "@/server/services/user-management.service";
import {
  createLeadershipAccountSchema,
  listUsersQuerySchema,
} from "@/server/validations/user-management.schema";

export async function GET(request: Request) {
  try {
    const access = await requireSystemAdministrator(request);
    if (access.response) return access.response;

    const params = Object.fromEntries(new URL(request.url).searchParams);
    const query = listUsersQuerySchema.parse(params);
    const result = await userManagementService.listUsers(
      access.session.user.id,
      query
    );

    return successResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const access = await requireSystemAdministrator(request, true);
    if (access.response) return access.response;

    const input = createLeadershipAccountSchema.parse(
      await readJsonBody(request)
    );
    const user = await userManagementService.createLeadershipAccount(
      access.session.user.id,
      input,
      {
        ipAddress: getClientIp(request),
        userAgent: request.headers.get("user-agent") ?? undefined,
      }
    );

    return createdResponse(user, "Leadership account created.");
  } catch (error) {
    return handleApiError(error);
  }
}
