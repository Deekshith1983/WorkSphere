import { z } from "zod";

export const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters long.")
  .max(128, "Password is too long.")
  .refine((val) => /[A-Z]/.test(val), {
    message: "Include at least one uppercase letter.",
  })
  .refine((val) => /[a-z]/.test(val), {
    message: "Include at least one lowercase letter.",
  })
  .refine((val) => /\d/.test(val), {
    message: "Include at least one number.",
  })
  .refine((val) => /[^A-Za-z0-9]/.test(val), {
    message: "Include at least one special character.",
  });

export const loginFormSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Work email is required.")
    .email("Enter a valid email address.")
    .transform((v) => v.toLowerCase()),
  password: z.string().min(1, "Password is required."),
  rememberMe: z.boolean(),
});

export const forgotPasswordFormSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Work email is required.")
    .email("Enter a valid email address.")
    .transform((v) => v.toLowerCase()),
});

export const resetPasswordFormSchema = z
  .object({
    newPassword: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type LoginFormValues = z.infer<typeof loginFormSchema>;
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordFormSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;
