
import "server-only";

import { redirect } from "next/navigation";

import { getCurrentSession } from "@/lib/auth/current-session";
import { authorizePortalAccess } from "@/server/services/authorization.service";

export async function requirePortalAccess() {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/portal/login");
  }

  const authorization = await authorizePortalAccess(session.user.id);

  if (!authorization.allowed) {
    redirect("/portal/access-denied");
  }

  return {
    session,
    authorization,
  };
}
