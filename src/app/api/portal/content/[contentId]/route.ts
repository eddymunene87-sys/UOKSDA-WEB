import { getClientIp } from "@/lib/security/client-ip";
import { handleApiError } from "@/server/errors/api-error-handler";
import { readJsonBody } from "@/server/http/api-request";
import { successResponse } from "@/server/http/api-response";
import { requireContentPortalAccess } from "@/server/http/require-content-portal-access";
import { publicContentService } from "@/server/services/public-content.service";
import {
  publicContentIdParamsSchema,
  reviewPublicContentSchema,
} from "@/server/validations/public-content.schema";

type RouteContext = {
  params: Promise<{ contentId: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const access = await requireContentPortalAccess(request, true);
    if (access.response) return access.response;

    const { contentId } = publicContentIdParamsSchema.parse(
      await context.params
    );
    const input = reviewPublicContentSchema.parse(
      await readJsonBody(request)
    );
    const content = await publicContentService.review(
      access.session.user.id,
      contentId,
      input,
      {
        ipAddress: getClientIp(request),
        userAgent: request.headers.get("user-agent") ?? undefined,
      }
    );

    return successResponse(content, "Public content status updated.");
  } catch (error) {
    return handleApiError(error);
  }
}
