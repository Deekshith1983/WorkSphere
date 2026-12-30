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

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
