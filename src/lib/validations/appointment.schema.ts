
import { z } from "zod";
import {
  dateSchema,
  idSchema,
} from "./common.schema";

export const appointmentScopeSchema = z.enum([
  "CHURCH",
  "DEPARTMENT",
  "MINISTRY",
  "DOCKET",
]);

export const createAppointmentSchema = z
  .object({
    userId: idSchema,
    positionTitle: z
      .string()
      .trim()
      .min(2, "Position title is required.")
      .max(100, "Position title cannot exceed 100 characters."),

    scope: appointmentScopeSchema,

    departmentId: idSchema.optional().nullable(),
    ministryId: idSchema.optional().nullable(),
    docketId: idSchema.optional().nullable(),

    startsAt: dateSchema,
    termEndsAt: dateSchema,

    appointedById: idSchema,
  })
  .superRefine((data, ctx) => {
    const hasDepartment = Boolean(data.departmentId);
    const hasMinistry = Boolean(data.ministryId);
    const hasDocket = Boolean(data.docketId);

    if (data.scope === "CHURCH") {
      if (hasDepartment || hasMinistry || hasDocket) {
        ctx.addIssue({
          code: "custom",
          message: "Church-wide appointments cannot reference a department, ministry or docket.",
          path: ["scope"],
        });
      }
    }

    if (data.scope === "DEPARTMENT") {
      if (!hasDepartment || hasMinistry || hasDocket) {
        ctx.addIssue({
          code: "custom",
          message: "A department appointment must reference only a department.",
          path: ["departmentId"],
        });
      }
    }

    if (data.scope === "MINISTRY") {
      if (!hasMinistry || hasDepartment || hasDocket) {
        ctx.addIssue({
          code: "custom",
          message: "A ministry appointment must reference only a ministry.",
          path: ["ministryId"],
        });
      }
    }

    if (data.scope === "DOCKET") {
      if (!hasDocket || hasDepartment || hasMinistry) {
        ctx.addIssue({
          code: "custom",
          message: "A docket appointment must reference only a docket.",
          path: ["docketId"],
        });
      }
    }

    if (data.startsAt >= data.termEndsAt) {
      ctx.addIssue({
        code: "custom",
        message: "The appointment end date must be after its start date.",
        path: ["termEndsAt"],
      });
    }
  });

export const appointmentIdSchema = z.object({
  id: idSchema,
});

export type CreateAppointmentInput = z.infer<
  typeof createAppointmentSchema
>;
