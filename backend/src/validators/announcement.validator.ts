import { z } from "zod";

export const announcementIdParamsSchema = z.object({
  id: z.coerce
    .number()
    .int()
    .positive("Announcement ID must be a positive integer."),
});

export const createAnnouncementSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, "Announcement title is required.")
      .max(200, "Title must be at most 200 characters."),
    body: z
      .string()
      .trim()
      .min(2, "Announcement message is required.")
      .max(5000, "Message must be at most 5000 characters."),
    target_type: z.enum(["all", "individual"], {
      errorMap: () => ({
        message: "target_type must be either 'all' or 'individual'.",
      }),
    }),
    target_id: z.coerce.number().int().positive().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.target_type === "individual" && !data.target_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["target_id"],
        message: "target_id is required when target_type is 'individual'.",
      });
    }
    if (data.target_type === "all" && data.target_id != null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["target_id"],
        message: "target_id must not be set when target_type is 'all'.",
      });
    }
  });

export const listAnnouncementsQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  target_type: z.enum(["all", "individual"]).optional(),
  from_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "from_date must be YYYY-MM-DD.")
    .optional(),
  to_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "to_date must be YYYY-MM-DD.")
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const myAnnouncementsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>;
export type ListAnnouncementsQuery = z.infer<typeof listAnnouncementsQuerySchema>;
export type MyAnnouncementsQuery = z.infer<typeof myAnnouncementsQuerySchema>;
