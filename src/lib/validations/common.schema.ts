
import { z } from "zod";

export const idSchema = z
  .string()
  .trim()
  .min(1, "ID is required.");

export const nameSchema = z
  .string()
  .trim()
  .min(2, "Name must contain at least 2 characters.")
  .max(100, "Name cannot exceed 100 characters.");

export const slugSchema = z
  .string()
  .trim()
  .min(2, "Slug must contain at least 2 characters.")
  .max(100, "Slug cannot exceed 100 characters.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use lowercase letters, numbers and single hyphens."
  );

export const descriptionSchema = z
  .string()
  .trim()
  .max(1000, "Description cannot exceed 1000 characters.")
  .optional()
  .nullable();

export const emailSchema = z
  .string()
  .trim()
  .email("Enter a valid email address.")
  .max(254, "Email address is too long.")
  .transform((email) => email.toLowerCase());

export const dateSchema = z.coerce.date();
