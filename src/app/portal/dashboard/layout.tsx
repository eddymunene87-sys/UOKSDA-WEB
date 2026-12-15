
import type { ReactNode } from "react";

import PortalShell from "@/components/portal/PortalShell";
import { requirePortalAccess } from "@/server/services/portal-access.service";

export const instant = false;

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { session, authorization } = await requirePortalAccess();

  return (
    <PortalShell
      fullName={session.user.fullName}
      isSystemAdministrator={authorization.isSystemAdministrator}
      transitionOnly={authorization.transitionOnly}
      appointments={authorization.appointments}
    >
      {children}
    </PortalShell>
  );
}
