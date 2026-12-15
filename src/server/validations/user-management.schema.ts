import { z } from "zod";

const userIdSchema = z.string().trim().min(1).max(128);

export const listUsersQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED", "DISABLED"]).optional(),
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const createLeadershipAccountSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(254),
    password: z.string().min(12).max(256),
  })
  .strict();

export const updateUserProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().email().max(254).optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "Provide at least one profile field to update.",
  });

export const updateUserStatusSchema = z
  .object({
    status: z.enum(["ACTIVE", "SUSPENDED", "DISABLED"]),
  })
  .strict();

export const updatePersonalProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().email().max(254).optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "Provide at least one profile field to update.",
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(256),
    newPassword: z.string().min(12).max(256),
  })
  .strict();

export const userIdParamsSchema = z.object({
  userId: userIdSchema,
});

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type CreateLeadershipAccountInput = z.infer<
  typeof createLeadershipAccountSchema
>;
export type UpdateUserProfileInput = z.infer<
  typeof updateUserProfileSchema
>;
export type UpdateUserStatusInput = z.infer<
  typeof updateUserStatusSchema
>;
