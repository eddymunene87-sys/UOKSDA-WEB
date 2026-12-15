import { createdResponse } from "@/server/http/api-response";
import { readJsonBody } from "@/server/http/api-request";
import { handleApiError } from "@/server/errors/api-error-handler";
import { getClientIp } from "@/lib/security/client-ip";
import { requireContentPortalAccess } from "@/server/http/require-content-portal-access";
import { publicContentService } from "@/server/services/public-content.service";
import { submitPublicContentSchema } from "@/server/validations/public-content.schema";

export async function POST(request: Request) {
  try {
    const access = await requireContentPortalAccess(request, true);
    if (access.response) return access.response;

    const input = submitPublicContentSchema.parse(
      await readJsonBody(request)
    );
    const content = await publicContentService.submitForApproval(
      access.session.user.id,
      input,
      {
        ipAddress: getClientIp(request),
        userAgent: request.headers.get("user-agent") ?? undefined,
      }
    );

    return createdResponse(
      content,
      "Your public content has been submitted for approval."
    );
  } catch (error) {
    return handleApiError(error);
  }
}
