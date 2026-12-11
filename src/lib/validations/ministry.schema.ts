
import { z } from "zod";
import {
  descriptionSchema,
  idSchema,
  nameSchema,
  slugSchema,
} from "./common.schema";

export const createMinistrySchema = z.object({
  name: nameSchema,
  slug: slugSchema,
  description: descriptionSchema,
  departmentId: idSchema.optional().nullable(),
});

export const updateMinistrySchema = createMinistrySchema
  .partial();

export const ministryIdSchema = z.object({
  id: idSchema,
});

export type CreateMinistryInput = z.infer<
  typeof createMinistrySchema
>;

export type UpdateMinistryInput = z.infer<
  typeof updateMinistrySchema
>;
