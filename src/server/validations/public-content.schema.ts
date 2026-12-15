import { z } from "zod";

const eventStartSchema = z.string().datetime().optional();
const eventEndSchema = z.string().datetime().optional();

export const submitPublicContentSchema = z
  .object({
    type: z.enum(["NEWS", "ANNOUNCEMENT", "EVENT"]),
    title: z.string().trim().min(3).max(160),
    summary: z.string().trim().min(10).max(500),
    body: z.string().trim().min(10).max(12_000),
    eventStartsAt: eventStartSchema,
    eventEndsAt: eventEndSchema,
    eventLocation: z.string().trim().max(200).optional(),
  })
  .strict()
  .superRefine((content, context) => {
    if (content.type === "EVENT") {
      if (!content.eventStartsAt) {
        context.addIssue({
          code: "custom",
          path: ["eventStartsAt"],
          message: "An event start date is required.",
        });
      }

      if (
        content.eventStartsAt &&
        content.eventEndsAt &&
        Date.parse(content.eventEndsAt) < Date.parse(content.eventStartsAt)
      ) {
        context.addIssue({
          code: "custom",
          path: ["eventEndsAt"],
          message: "The event end date must be after its start date.",
        });
      }
    } else if (
      content.eventStartsAt ||
      content.eventEndsAt ||
      content.eventLocation
    ) {
      context.addIssue({
        code: "custom",
        message: "Event details can only be provided for events.",
      });
    }
  });

export const reviewPublicContentSchema = z
  .object({
    action: z.enum(["PUBLISH", "REJECT", "ARCHIVE"]),
    reason: z.string().trim().min(5).max(500).optional(),
  })
  .strict()
  .superRefine((input, context) => {
    if (input.action === "REJECT" && !input.reason) {
      context.addIssue({
        code: "custom",
        path: ["reason"],
        message: "A reason is required when rejecting content.",
      });
    }

    if (input.action !== "REJECT" && input.reason) {
      context.addIssue({
        code: "custom",
        path: ["reason"],
        message: "A reason is only allowed when rejecting content.",
      });
    }
  });

export const publicContentIdParamsSchema = z.object({
  contentId: z.string().trim().min(1).max(128),
});

export type SubmitPublicContentInput = z.infer<
  typeof submitPublicContentSchema
>;
export type ReviewPublicContentInput = z.infer<
  typeof reviewPublicContentSchema
>;
