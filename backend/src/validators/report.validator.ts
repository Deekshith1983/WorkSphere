import { z } from "zod";

export const reportEmployeeIdParamsSchema = z.object({
  id: z.coerce.number().int().positive("Employee ID must be a positive integer."),
});

const dateStrSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format.");

export const baseReportQuerySchema = z.object({
  period: z.enum(["today", "week", "month", "custom"]).optional(),
  from_date: dateStrSchema.optional(),
  to_date: dateStrSchema.optional(),
});

export const taskReportQuerySchema = baseReportQuerySchema.extend({
  assigned_to: z.coerce.number().int().positive().optional(),
  priority: z.enum(["High", "Medium", "Low"]).optional(),
  status: z
    .enum(["assigned", "accepted", "rejected", "in_progress", "submitted", "approved"])
    .optional(),
});

export const attendanceReportQuerySchema = baseReportQuerySchema.extend({
  user_id: z.coerce.number().int().positive().optional(),
});

export const issueReportQuerySchema = baseReportQuerySchema.extend({
  assigned_to: z.coerce.number().int().positive().optional(),
  status: z
    .enum(["reported", "assigned", "in_progress", "completed", "resolved", "closed"])
    .optional(),
});

export type BaseReportQuery = z.infer<typeof baseReportQuerySchema>;
export type TaskReportQuery = z.infer<typeof taskReportQuerySchema>;
export type AttendanceReportQuery = z.infer<typeof attendanceReportQuerySchema>;
export type IssueReportQuery = z.infer<typeof issueReportQuerySchema>;
