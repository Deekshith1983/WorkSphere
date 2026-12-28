import { z } from "zod";

export const issueIdParamsSchema = z.object({
  id: z.coerce.number().int().positive("Issue ID must be a positive integer."),
});

const issueStatusFilterSchema = z.enum([
  "reported",
  "assigned",
  "in_progress",
  "completed",
  "resolved",
  "closed",
]);

export const createIssueSchema = z.object({
  title: z.string().trim().min(2, "Title is required.").max(200),
  description: z.string().trim().max(5000).nullable().optional(),
  latitude: z.coerce.number().min(-90).max(90).nullable().optional(),
  longitude: z.coerce.number().min(-180).max(180).nullable().optional(),
});

export const assignIssueSchema = z.object({
  assigned_to: z.coerce.number().int().positive(),
  due_at: z.string().trim().min(10, "Valid due_at deadline is required.").nullable().optional(),
});

export const convertIssueToTaskSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  assigned_to: z.coerce.number().int().positive(),
  priority: z.enum(["High", "Medium", "Low"]),
  start_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "start_date must be YYYY-MM-DD."),
  due_at: z.string().trim().min(10, "Valid due_at deadline is required."),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  radius_m: z.coerce.number().int().positive().max(10000).nullable().optional(),
});

export const listIssuesQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  status: issueStatusFilterSchema.optional(),
  assigned_to: z.coerce.number().int().positive().optional(),
  reported_by: z.coerce.number().int().positive().optional(),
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

export const myIssuesQuerySchema = z.object({
  status: issueStatusFilterSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateIssueInput = z.infer<typeof createIssueSchema>;
export type AssignIssueInput = z.infer<typeof assignIssueSchema>;
export type ConvertIssueToTaskInput = z.infer<typeof convertIssueToTaskSchema>;
export type ListIssuesQuery = z.infer<typeof listIssuesQuerySchema>;
export type MyIssuesQuery = z.infer<typeof myIssuesQuerySchema>;
