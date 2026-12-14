
import { isSameOriginRequest } from "@/lib/security/request-security";
import { getClientIp } from "@/lib/security/client-ip";
import { authService } from "@/server/services/auth.service";
import { setSessionCookie } from "@/lib/auth/session-cookie";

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

    const password =
      typeof body.password === "string" ? body.password : "";

    if (
      !email ||
      email.length > 254 ||
      !password ||
      password.length > 256
    ) {
      return Response.json(
        { success: false, message: "Invalid email or password." },
        { status: 400 }
      );
    }

    const ipAddress = getClientIp(request);

    if (
      process.env.NODE_ENV === "production" &&
      process.env.VERCEL === "1" &&
      !ipAddress
    ) {
      return Response.json(
        { success: false, message: "Unable to process login request." },
        { status: 503 }
      );
    }

    const userAgent = request.headers.get("user-agent") ?? undefined;

    const result = await authService.login(email, password, {
      ipAddress,
      userAgent,
    });

    if (!result) {
      return Response.json(
        {
          success: false,
          message: "Invalid email or password.",
        },
        { status: 401 }
      );
    }

    await setSessionCookie(result.token, result.expiresAt);

    return Response.json({
      success: true,
      message: "Login successful.",
      user: result.user,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Login failed.";

    return Response.json(
      { success: false, message },
      { status: 401 }
    );
  }
}
