import { z } from "zod";

const phoneSchema = z
  .string()
  .trim()
  .regex(/^\d{10}$/, "Phone number must be exactly 10 digits.")
  .nullable()
  .optional();

export const employeeIdParamsSchema = z.object({
  id: z.coerce.number().int().positive("Employee ID must be a positive integer."),
});

export const createEmployeeSchema = z.object({
  employee_code: z
    .string()
    .trim()
    .min(1, "Employee code is required.")
    .max(30, "Employee code must be at most 30 characters."),
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(120, "Name must be at most 120 characters."),
  email: z
    .string()
    .trim()
    .email("Please provide a valid email address.")
    .max(150)
    .toLowerCase(),
  phone: phoneSchema,
  designation: z
    .string()
    .trim()
    .min(1, "Designation cannot be empty.")
    .max(100, "Designation must be at most 100 characters.")
    .nullable()
    .optional(),
  password: z
    .string()
    .min(8, "Temporary password must be at least 8 characters long.")
    .max(128, "Password is too long.")
    .optional(),
});

export const updateEmployeeSchema = z
  .object({
    employee_code: z.string().trim().min(1).max(30).optional(),
    name: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().email().max(150).toLowerCase().optional(),
    phone: phoneSchema,
    designation: z.string().trim().min(1).max(100).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update.",
  });

export const updateEmployeeStatusSchema = z.object({
  is_active: z.boolean({ required_error: "is_active boolean is required." }),
});

export const updateMyProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    phone: phoneSchema,
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one permitted field (name or phone) to update.",
  });

export const listEmployeesQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  designation: z.string().trim().max(100).optional(),
  is_active: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  sort_by: z
    .enum(["id", "name", "employee_code", "email", "designation", "is_active"])
    .default("id"),
  sort_order: z
    .enum(["asc", "desc"])
    .default("asc")
    .transform((v) => (v === "desc" ? "DESC" : "ASC") as "ASC" | "DESC"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
export type UpdateEmployeeStatusInput = z.infer<typeof updateEmployeeStatusSchema>;
export type UpdateMyProfileInput = z.infer<typeof updateMyProfileSchema>;
export type ListEmployeesQuery = z.infer<typeof listEmployeesQuerySchema>;
