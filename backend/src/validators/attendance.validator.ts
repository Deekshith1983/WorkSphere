import { z } from "zod";

export const attendanceIdParamsSchema = z.object({
  id: z.coerce.number().int().positive("ID must be a positive integer."),
});

const requiredBooleanField = z
  .preprocess((val) => {
    if (val === true || val === "true") return true;
    if (val === false || val === "false") return false;
    return val;
  }, z.boolean({ required_error: "location_enabled is required.", invalid_type_error: "location_enabled must be true or false." }));

const requiredCoordinate = (label: string, min: number, max: number) =>
  z.preprocess(
    (val) => (val === "" || val === null ? undefined : val),
    z.coerce
      .number({
        required_error: `${label} is required.`,
        invalid_type_error: `${label} must be a valid number.`,
      })
      .min(min, `${label} must be between ${min} and ${max}.`)
      .max(max, `${label} must be between ${min} and ${max}.`)
  );

export const attendanceActionSchema = z.object({
  location_enabled: requiredBooleanField,
  latitude: requiredCoordinate("Latitude", -90, 90),
  longitude: requiredCoordinate("Longitude", -180, 180),
  device_id: z
    .string({ required_error: "Device ID is required." })
    .trim()
    .min(1, "Device ID is required.")
    .max(255, "Device ID is too long."),
});

const statusFilterSchema = z.enum([
  "Present",
  "Incomplete",
  "Absent",
  "Upcoming",
]);

export const listAttendanceQuerySchema = z.object({
  user_id: z.coerce.number().int().positive().optional(),
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD.")
    .optional(),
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
  status: statusFilterSchema.optional(),
  is_late: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const myAttendanceQuerySchema = z.object({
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

export type AttendanceActionInput = z.infer<typeof attendanceActionSchema>;
export type ListAttendanceQuery = z.infer<typeof listAttendanceQuerySchema>;
export type MyAttendanceQuery = z.infer<typeof myAttendanceQuerySchema>;
