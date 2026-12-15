import { createHash, timingSafeEqual } from "node:crypto";

export function isAuthorizedCronRequest(request: Request): boolean {
  const secret = process.env.CRON_SECRET;

  if (!secret || secret.length < 32) {
    return false;
  }

  const authorization = request.headers.get("authorization") ?? "";
  const prefix = "Bearer ";

  if (!authorization.startsWith(prefix)) {
    return false;
  }

  const providedSecret = authorization.slice(prefix.length);

  if (!providedSecret) {
    return false;
  }

  const expectedHash = createHash("sha256")
    .update(secret, "utf8")
    .digest();
  const providedHash = createHash("sha256")
    .update(providedSecret, "utf8")
    .digest();

  return timingSafeEqual(expectedHash, providedHash);
}
