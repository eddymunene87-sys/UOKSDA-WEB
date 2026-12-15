
import type { ReactNode } from "react";

import { requirePortalAccess } from "@/server/services/portal-access.service";

export const instant = false;

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requirePortalAccess();

  return <>{children}</>;
}
