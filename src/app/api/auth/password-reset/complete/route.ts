
import { isSameOriginRequest } from "@/lib/security/request-security";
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

    const token =
      typeof body.token === "string" ? body.token : "";

    const password =
      typeof body.password === "string" ? body.password : "";

    if (!token || !password) {
      return Response.json(
        {
          success: false,
          message: "Invalid password reset request.",
        },
        { status: 400 }
      );
    }

    await passwordResetService.completeReset(token, password);

    return Response.json({
      success: true,
      message: "Your password has been reset successfully.",
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to reset password.";

    return Response.json(
      { success: false, message },
      { status: 400 }
    );
  }
}
