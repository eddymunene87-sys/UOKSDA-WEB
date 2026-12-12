
import { z } from "zod";
import { emailSchema, nameSchema, idSchema } from "./common.schema";

export const createUserSchema = z.object({
  fullName: nameSchema,
  email: emailSchema,
  password: z
    .string()
    .min(12, "Password must contain at least 12 characters.")
    .max(128, "Password cannot exceed 128 characters."),
});

export const updateUserProfileSchema = z.object({
  fullName: nameSchema.optional(),
  email: emailSchema.optional(),
});

export const userIdSchema = z.object({
  id: idSchema,
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserProfileInput = z.infer<
  typeof updateUserProfileSchema
>;
