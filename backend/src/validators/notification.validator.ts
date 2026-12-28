import { z } from "zod";

export const notificationIdParamsSchema = z.object({
  id: z.coerce.number().int().positive("Notification ID must be a positive integer."),
});

export const deviceTokenSchema = z.object({
  fcm_token: z
    .string()
    .trim()
    .min(10, "Invalid FCM token.")
    .max(500, "FCM token is too long."),
});

export const listNotificationsQuerySchema = z.object({
  type: z.string().trim().max(50).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type DeviceTokenInput = z.infer<typeof deviceTokenSchema>;
export type ListNotificationsQuery = z.infer<typeof listNotificationsQuerySchema>;
