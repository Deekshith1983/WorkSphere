import { z } from "zod";

export const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Task title is required.")
    .max(200, "Title must be at most 200 characters."),
  description: z.string().trim().max(5000, "Description is too long."),
  assigned_to: z.string().min(1, "Select an active employee."),
  priority: z.enum(["High", "Medium", "Low"]),
  start_date: z.string().min(1, "Start date is required."),
  due_at: z.string().min(1, "Deadline date and time is required."),
  latitude: z
    .number({ message: "Select a task location on the map." })
    .min(-90)
    .max(90),
  longitude: z
    .number({ message: "Select a task location on the map." })
    .min(-180)
    .max(180),
  radius_m: z
    .number({ message: "Radius is required." })
    .int()
    .min(10, "Minimum radius is 10 meters.")
    .max(10000, "Maximum radius is 10,000 meters."),
});

export type TaskFormValues = z.infer<typeof taskFormSchema>;
