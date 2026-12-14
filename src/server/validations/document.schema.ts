
import { z } from "zod";

const documentScopeSchema = z.enum([
  "CHURCH",
  "DEPARTMENT",
  "MINISTRY",
  "DOCKET",
]);

const documentAccessLevelSchema = z.enum([
  "VIEW",
  "DOWNLOAD",
  "EDIT",
  "MANAGE",
]);

const documentTitleSchema = z
  .string()
  .trim()
  .min(3, "Document title must contain at least 3 characters.")
  .max(200, "Document title cannot exceed 200 characters.");

const optionalDescriptionSchema = z
  .string()
  .trim()
  .max(2000, "Description cannot exceed 2000 characters.")
  .nullable()
  .optional();

const optionalCategorySchema = z
  .string()
  .trim()
  .max(100, "Category cannot exceed 100 characters.")
  .nullable()
  .optional();

export const createDocumentSchema = z
  .object({
    title: documentTitleSchema,
    description: optionalDescriptionSchema,
    category: optionalCategorySchema,
    scope: documentScopeSchema,
    departmentId: z.string().min(1).nullable().optional(),
    ministryId: z.string().min(1).nullable().optional(),
    docketId: z.string().min(1).nullable().optional(),
  })
  .superRefine((data, context) => {
    const hasDepartment = Boolean(data.departmentId);
    const hasMinistry = Boolean(data.ministryId);
    const hasDocket = Boolean(data.docketId);

    const valid =
      (data.scope === "CHURCH" &&
        !hasDepartment && !hasMinistry && !hasDocket) ||
      (data.scope === "DEPARTMENT" &&
        hasDepartment && !hasMinistry && !hasDocket) ||
      (data.scope === "MINISTRY" &&
        !hasDepartment && hasMinistry && !hasDocket) ||
      (data.scope === "DOCKET" &&
        !hasDepartment && !hasMinistry && hasDocket);

    if (!valid) {
      context.addIssue({
        code: "custom",
        message:
          "The selected scope must have exactly its corresponding department, ministry, or docket.",
        path: ["scope"],
      });
    }
  });

export const updateDocumentMetadataSchema = z
  .object({
    title: documentTitleSchema.optional(),
    description: optionalDescriptionSchema,
    category: optionalCategorySchema,
  })
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    {
      message: "Provide at least one field to update.",
    }
  );

export const grantDocumentAccessSchema = z.object({
  userId: z.string().min(1, "User ID is required."),
  accessLevel: documentAccessLevelSchema,
  expiresAt: z.coerce.date().optional().nullable(),
});

export const publishDocumentSchema = z.object({
  documentId: z.string().min(1, "Document ID is required."),
});

export const archiveDocumentSchema = z.object({
  documentId: z.string().min(1, "Document ID is required."),
});

export type CreateDocumentInput = z.infer<
  typeof createDocumentSchema
>;

export type UpdateDocumentMetadataInput = z.infer<
  typeof updateDocumentMetadataSchema
>;

export type GrantDocumentAccessInput = z.infer<
  typeof grantDocumentAccessSchema
>;
