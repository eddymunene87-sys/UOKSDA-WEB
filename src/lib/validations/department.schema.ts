
import { z } from "zod";
import {
  descriptionSchema,
  idSchema,
  nameSchema,
  slugSchema,
} from "./common.schema";

export const createDepartmentSchema = z.object({
  name: nameSchema,
  slug: slugSchema,
  description: descriptionSchema,
});

export const updateDepartmentSchema = createDepartmentSchema
  .partial();

export const departmentIdSchema = z.object({
  id: idSchema,
});

export type CreateDepartmentInput = z.infer<
  typeof createDepartmentSchema
>;

export type UpdateDepartmentInput = z.infer<
  typeof updateDepartmentSchema
>;
