import { z } from "zod";

export const taskIdParamsSchema = z.object({
  id: z.coerce.number().int().positive("Task ID must be a positive integer."),
});

const prioritySchema = z.enum(["High", "Medium", "Low"]);
const statusSchema = z.enum([
  "assigned",
  "accepted",
  "rejected",
  "in_progress",
  "submitted",
  "approved",
]);

export const createTaskSchema = z.object({
  title: z.string().trim().min(2, "Title is required.").max(200),
  description: z.string().trim().max(5000).nullable().optional(),
  assigned_to: z.coerce.number().int().positive(),
  priority: prioritySchema,
  start_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "start_date must be YYYY-MM-DD."),
  due_at: z.string().trim().min(10, "Valid due_at datetime is required."),
  latitude: z.number({ required_error: "Task latitude is required." }).min(-90).max(90),
  longitude: z.number({ required_error: "Task longitude is required." }).min(-180).max(180),
  radius_m: z.coerce
    .number({ required_error: "Task attendance radius (radius_m) is required." })
    .int()
    .positive("radius_m must be greater than 0.")
    .max(10000),
  issue_id: z.coerce.number().int().positive().nullable().optional(),
});

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(2).max(200).optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    priority: prioritySchema.optional(),
    start_date: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "start_date must be YYYY-MM-DD.")
      .optional(),
    due_at: z.string().trim().min(10).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    radius_m: z.coerce.number().int().positive().max(10000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update.",
  });

export const assignTaskSchema = z.object({
  assigned_to: z.coerce.number().int().positive(),
  note: z.string().trim().max(1000).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  radius_m: z.coerce.number().int().positive().max(10000).optional(),
});

export const rejectionRequestSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Rejection reason must be at least 5 characters.")
    .max(1000),
});

export const rejectionDecisionSchema = z.object({
  decision: z.enum(["approve", "deny"]),
  note: z.string().trim().max(1000).optional(),
});

export const progressUpdateSchema = z.object({
  note: z.string().trim().min(1, "Progress note is required.").max(2000),
});

export const reviewTaskSchema = z.object({
  decision: z.enum(["approve", "request_changes"]),
  note: z.string().trim().max(2000).optional(),
  due_at: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(new Date(val).getTime()), {
      message: "due_at must be a valid ISO date/time string.",
    })
    .optional(),
});

export const listTasksQuerySchema = z.object({
  assigned_to: z.coerce.number().int().positive().optional(),
  priority: prioritySchema.optional(),
  status: statusSchema.optional(),
  due_before: z.string().trim().optional(),
  due_after: z.string().trim().optional(),
  search: z.string().trim().max(200).optional(),
  overdue: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const myTasksQuerySchema = z.object({
  priority: prioritySchema.optional(),
  status: statusSchema.optional(),
  overdue: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type AssignTaskInput = z.infer<typeof assignTaskSchema>;
export type RejectionRequestInput = z.infer<typeof rejectionRequestSchema>;
export type RejectionDecisionInput = z.infer<typeof rejectionDecisionSchema>;
export type ProgressUpdateInput = z.infer<typeof progressUpdateSchema>;
export type ReviewTaskInput = z.infer<typeof reviewTaskSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
export type MyTasksQuery = z.infer<typeof myTasksQuerySchema>;
