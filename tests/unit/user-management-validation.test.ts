import assert from "node:assert/strict";
import test from "node:test";

import {
  createLeadershipAccountSchema,
  changePasswordSchema,
  listUsersQuerySchema,
  updatePersonalProfileSchema,
  updateUserProfileSchema,
  updateUserStatusSchema,
} from "../../src/server/validations/user-management.schema";

test("user list query bounds pagination and accepts search and status filters", () => {
  assert.deepEqual(
    listUsersQuerySchema.parse({
      search: "  Lydia  ",
      status: "SUSPENDED",
      page: "2",
      pageSize: "50",
    }),
    {
      search: "Lydia",
      status: "SUSPENDED",
      page: 2,
      pageSize: 50,
    }
  );
  assert.equal(
    listUsersQuerySchema.safeParse({ pageSize: "101" }).success,
    false
  );
  assert.equal(
    listUsersQuerySchema.safeParse({ page: "100001" }).success,
    false
  );
});

test("account creation requires a valid password and rejects privilege fields", () => {
  const valid = {
    fullName: " Lydia Mwangi ",
    email: "LYDIA@example.org",
    password: "A secure first password",
  };
  assert.deepEqual(createLeadershipAccountSchema.parse(valid), {
    fullName: "Lydia Mwangi",
    email: "LYDIA@example.org",
    password: "A secure first password",
  });
  assert.equal(
    createLeadershipAccountSchema.safeParse({
      ...valid,
      role: "SYSTEM_ADMINISTRATOR",
    }).success,
    false
  );
  assert.equal(
    createLeadershipAccountSchema.safeParse({
      ...valid,
      password: "short",
    }).success,
    false
  );
});

test("profile updates reject role and status changes and empty updates", () => {
  assert.equal(
    updateUserProfileSchema.safeParse({
      fullName: "New Name",
      role: "SYSTEM_ADMINISTRATOR",
    }).success,
    false
  );
  assert.equal(
    updateUserProfileSchema.safeParse({ status: "DISABLED" }).success,
    false
  );
  assert.equal(updateUserProfileSchema.safeParse({}).success, false);
});

test("status updates allow only lifecycle statuses", () => {
  assert.deepEqual(updateUserStatusSchema.parse({ status: "SUSPENDED" }), {
    status: "SUSPENDED",
  });
  assert.equal(
    updateUserStatusSchema.safeParse({
      status: "SYSTEM_ADMINISTRATOR",
    }).success,
    false
  );
});

test("personal profile and password inputs cannot change account privileges", () => {
  assert.equal(
    updatePersonalProfileSchema.safeParse({
      fullName: "New Name",
      status: "DISABLED",
    }).success,
    false
  );
  assert.equal(
    changePasswordSchema.safeParse({
      currentPassword: "old password",
      newPassword: "a secure new password",
      role: "SYSTEM_ADMINISTRATOR",
    }).success,
    false
  );
  assert.equal(
    changePasswordSchema.safeParse({
      currentPassword: "",
      newPassword: "a secure new password",
    }).success,
    false
  );
});
