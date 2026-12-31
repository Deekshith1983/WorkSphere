import { z } from "zod";

const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters long.")
  .max(128, "Password is too long.")
  .refine((val) => /[A-Z]/.test(val), {
    message: "Password must include at least one uppercase letter.",
  })
  .refine((val) => /[a-z]/.test(val), {
    message: "Password must include at least one lowercase letter.",
  })
  .refine((val) => /\d/.test(val), {
    message: "Password must include at least one number.",
  })
  .refine((val) => /[^A-Za-z0-9]/.test(val), {
    message: "Password must include at least one special character.",
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Please provide a valid email address.").toLowerCase(),
  password: z.string().min(1, "Password is required."),
  device_id: z
    .string()
    .trim()
    .min(1, "Device ID cannot be empty.")
    .max(255, "Device ID is too long.")
    .optional(),
  client: z.enum(["mobile", "web"]).optional(),
});

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, "Current password is required.").optional(),
    new_password: strongPasswordSchema,
  })
  .refine(
    (data) =>
      !data.current_password || data.current_password !== data.new_password,
    {
      message: "New password must be different from current password.",
      path: ["new_password"],
    }
  );

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please provide a valid email address.")
    .toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(1, "Reset token is required."),
  new_password: strongPasswordSchema,
});

export const updateMeSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(120, "Name must be at most 120 characters.")
      .optional(),
    phone: z
      .string()
      .trim()
      .regex(/^\d{10}$/, "Phone number must be exactly 10 digits.")
      .nullable()
      .optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one permitted field (name or phone) to update.",
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type UpdateMeInput = z.infer<typeof updateMeSchema>;
