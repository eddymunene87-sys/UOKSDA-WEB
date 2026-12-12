
import { z } from "zod";
import {
  descriptionSchema,
  idSchema,
  nameSchema,
  slugSchema,
} from "./common.schema";

export const createDocketSchema = z.object({
  name: nameSchema,
  slug: slugSchema,
  description: descriptionSchema,
});

export const updateDocketSchema = createDocketSchema.partial();

export const docketIdSchema = z.object({
  id: idSchema,
});

export type CreateDocketInput = z.infer<
  typeof createDocketSchema
>;

export type UpdateDocketInput = z.infer<
  typeof updateDocketSchema
>;
