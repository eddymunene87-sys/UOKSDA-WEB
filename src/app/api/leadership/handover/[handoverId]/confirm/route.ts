import { z } from "zod";
import { getCurrentSession } from "@/lib/auth/current-session";
import { isSameOriginRequest } from "@/lib/security/request-security";
import { authorizePortalAccess } from "@/server/services/authorization.service";
import { confirmFirstElderHandover } from "@/server/services/first-elder-handover.service";

const paramsSchema = z.object({
  handoverId: z.string().min(1),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ handoverId: string }> }
) {
  if (!isSameOriginRequest(request)) {
    return Response.json(
      { success: false, message: "Invalid request origin." },
      { status: 403 }
    );
  }

  const session = await getCurrentSession();

  if (!session) {
    return Response.json(
      { success: false, message: "Authentication required." },
      { status: 401 }
    );
  }

  const authorization = await authorizePortalAccess(session.user.id);

  if (!authorization.transitionOnly) {
    return Response.json(
      { success: false, message: "Transition-only access is required." },
      { status: 403 }
    );
  }

  const params = await context.params;
  const parsedParams = paramsSchema.safeParse(params);

  if (!parsedParams.success) {
    return Response.json(
      { success: false, message: "Invalid handover identifier." },
      { status: 400 }
    );
  }

  try {
    const result = await confirmFirstElderHandover(
      parsedParams.data.handoverId,
      session.user.id
    );

    return Response.json({
      success: true,
      message: "First Elder handover confirmed successfully.",
      result,
    });
  } catch (error) {
    console.error("Handover confirmation failed:", error);

    return Response.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Unable to confirm handover. Please try again.",
      },
      { status: 409 }
    );
  }
}