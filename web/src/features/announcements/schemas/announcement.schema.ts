import { z } from "zod";

export const createAnnouncementSchema = z
  .object({
    target_type: z.enum(["all", "individual"]),
    target_id: z.string().optional(),
    title: z
      .string()
      .trim()
      .min(2, "Title must be at least 2 characters.")
      .max(200, "Title must be at most 200 characters."),
    body: z
      .string()
      .trim()
      .min(2, "Message must be at least 2 characters.")
      .max(5000, "Message must be at most 5000 characters."),
  })
  .superRefine((data, ctx) => {
    if (data.target_type === "individual") {
      const parsed = Number(data.target_id);
      if (!data.target_id || !Number.isInteger(parsed) || parsed <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["target_id"],
          message: "Please select an active employee.",
        });
      }
    }
  });

export type CreateAnnouncementFormValues = z.infer<
  typeof createAnnouncementSchema
>;
