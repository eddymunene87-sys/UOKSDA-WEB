
import "server-only";

import { isIP } from "node:net";

export function getClientIp(request: Request): string | undefined {
  const isVercelProduction =
    process.env.NODE_ENV === "production" &&
    process.env.VERCEL === "1";

  if (isVercelProduction) {
    const candidate = request.headers
      .get("x-vercel-forwarded-for")
      ?.trim();

    if (!candidate || isIP(candidate) === 0) {
      return undefined;
    }

    return candidate;
  }

  // Development only. Do not trust forwarded headers in production.
  if (process.env.NODE_ENV !== "production") {
    const candidate = request.headers
      .get("x-forwarded-for")
      ?.split(",")[0]
      ?.trim();

    if (candidate && isIP(candidate) !== 0) {
      return candidate;
    }

    return "127.0.0.1";
  }

  return undefined;
}
