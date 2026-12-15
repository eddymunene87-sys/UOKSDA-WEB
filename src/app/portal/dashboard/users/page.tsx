import { redirect } from "next/navigation";

import UserManagementPanel from "@/components/portal/UserManagementPanel";
import { listUsersQuerySchema } from "@/server/validations/user-management.schema";
import { userManagementService } from "@/server/services/user-management.service";
import { requirePortalAccess } from "@/server/services/portal-access.service";

export const instant = false;

export default async function UserManagementPage() {
  const { session, authorization } = await requirePortalAccess();

  if (!authorization.isSystemAdministrator || authorization.transitionOnly) {
    redirect("/portal/access-denied");
  }

  const initialAccounts = await userManagementService.listUsers(
    session.user.id,
    listUsersQuerySchema.parse({})
  );

  return (
    <UserManagementPanel
      initialAccounts={{
        ...initialAccounts,
        users: initialAccounts.users.map((user) => ({
          ...user,
          createdAt: user.createdAt.toISOString(),
          updatedAt: user.updatedAt.toISOString(),
        })),
      }}
    />
  );
}
