import { z } from "zod";

const optionalPhoneSchema = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{10}$/.test(v), {
    message: "Phone number must be exactly 10 digits.",
  });

export const createEmployeeFormSchema = z.object({
  employee_code: z
    .string()
    .trim()
    .min(1, "Employee code is required.")
    .max(30, "Employee code must be at most 30 characters."),
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name must be at most 120 characters."),
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .email("Enter a valid email address.")
    .transform((v) => v.toLowerCase()),
  phone: optionalPhoneSchema,
  designation: z
    .string()
    .trim()
    .max(100, "Designation must be at most 100 characters."),
  password: z
    .string()
    .refine((v) => v === "" || v.length >= 8, {
      message: "Leave blank to auto-generate, or enter at least 8 characters.",
    }),
});

export const editEmployeeFormSchema = z.object({
  employee_code: z
    .string()
    .trim()
    .min(1, "Employee code is required.")
    .max(30, "Employee code must be at most 30 characters."),
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name must be at most 120 characters."),
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .email("Enter a valid email address.")
    .transform((v) => v.toLowerCase()),
  phone: optionalPhoneSchema,
  designation: z
    .string()
    .trim()
    .max(100, "Designation must be at most 100 characters."),
});

export type CreateEmployeeFormValues = z.infer<typeof createEmployeeFormSchema>;
export type EditEmployeeFormValues = z.infer<typeof editEmployeeFormSchema>;
