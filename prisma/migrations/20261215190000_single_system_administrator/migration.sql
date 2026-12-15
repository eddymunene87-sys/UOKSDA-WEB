CREATE UNIQUE INDEX "User_single_system_administrator_idx"
ON "User" ("role")
WHERE "role" = 'SYSTEM_ADMINISTRATOR';
