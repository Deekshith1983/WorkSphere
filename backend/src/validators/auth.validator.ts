import { z } from "zod";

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
    new_password: z
      .string()
      .min(8, "New password must be at least 8 characters long.")
      .max(128, "New password is too long."),
  })
  .refine(
    (data) =>
      !data.current_password || data.current_password !== data.new_password,
    {
      message: "New password must be different from current password.",
      path: ["new_password"],
    }
  );

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
