
import "server-only";

import { getSessionCookie } from "@/lib/auth/session-cookie";
import { sessionService } from "@/server/services/session.service";

export async function getCurrentSession() {
  const token = await getSessionCookie();

  if (!token) {
    return null;
  }

  return sessionService.validateSession(token);
}
