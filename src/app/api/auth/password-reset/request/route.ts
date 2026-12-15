
import { isSameOriginRequest } from "@/lib/security/request-security";
import { getClientIp } from "@/lib/security/client-ip";
import { passwordResetRateLimitService } from "@/server/services/password-reset-rate-limit.service";
import { passwordResetService } from "@/server/services/password-reset.service";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return Response.json(
      { success: false, message: "Invalid request origin." },
      { status: 403 }
    );
  }

  try {
    const contentType = request.headers.get("content-type");

    if (!contentType?.includes("application/json")) {
      return Response.json(
        { success: false, message: "Invalid request format." },
        { status: 415 }
      );
    }

    const body = await request.json();

    const email =
      typeof body.email === "string" ? body.email.trim() : "";

    if (!email || email.length > 254) {
      return Response.json(
        { success: false, message: "Invalid email address." },
        { status: 400 }
      );
    }

    const ipAddress = getClientIp(request);

    if (!ipAddress) {
      return Response.json(
        {
          success: false,
          message: "Unable to process your request.",
        },
        { status: 503 }
      );
    }

    const blocked =
      await passwordResetRateLimitService.isBlocked(ipAddress);

    if (blocked) {
      return Response.json(
        {
          success: false,
          message: "Too many requests. Please try again later.",
        },
        {
          status: 429,
          headers: { "Retry-After": "900" },
        }
      );
    }

    await passwordResetRateLimitService.recordRequest(ipAddress);

    await passwordResetService.requestReset(email);

    return Response.json({
      success: true,
      message:
        "If an eligible account exists, password reset instructions will be sent.",
    });
  } catch (error) {
    console.error("Password reset request failed:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to process your request.",
      },
      { status: 500 }
    );
  }
}
