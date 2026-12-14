import { z } from "zod";
import { getCurrentSession } from "@/lib/auth/current-session";
import { isSameOriginRequest } from "@/lib/security/request-security";
import { authorizePortalAccess } from "@/server/services/authorization.service";
import { initiateFirstElderHandover } from "@/server/services/first-elder-handover.service";

const initiateSchema = z.object({
  regimeId: z.string().min(1),
  incomingAppointmentId: z.string().min(1),
  notes: z.string().max(2000).optional(),
});

export async function POST(request: Request) {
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

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      { success: false, message: "Invalid request body." },
      { status: 400 }
    );
  }

  const parsed = initiateSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      {
        success: false,
        message: "Invalid handover details.",
        errors: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  try {
    const handover = await initiateFirstElderHandover({
      ...parsed.data,
      actorUserId: session.user.id,
    });

    return Response.json(
      {
        success: true,
        message: "First Elder handover initiated.",
        handover,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Handover initiation failed:", error);

    return Response.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Unable to initiate handover. Please try again.",
      },
      { status: 409 }
    );
  }
}