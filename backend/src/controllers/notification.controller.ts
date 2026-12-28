import type { Request, Response } from "express";

import { notificationService } from "../services/notification.service";
import { sendSuccess } from "../utils/apiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import type {
  DeviceTokenInput,
  ListNotificationsQuery,
} from "../validators/notification.validator";

export const notificationController = {
  registerDeviceToken: asyncHandler(async (req: Request, res: Response) => {
    const { fcm_token } = req.body as DeviceTokenInput;
    const saved = notificationService.registerDeviceToken(req.user!.id, fcm_token);
    sendSuccess(
      res,
      { id: saved.id, fcm_token: saved.fcm_token },
      "FCM device token registered successfully."
    );
  }),

  removeDeviceToken: asyncHandler(async (req: Request, res: Response) => {
    const { fcm_token } = req.body as DeviceTokenInput;
    const removed = notificationService.removeDeviceToken(req.user!.id, fcm_token);
    sendSuccess(res, { removed: removed > 0 }, "FCM device token removed.");
  }),

  list: asyncHandler(async (req: Request, res: Response) => {
    const result = notificationService.listNotifications(
      req.user!.id,
      req.query as unknown as ListNotificationsQuery,
      false
    );
    sendSuccess(res, result, "Notifications retrieved successfully.");
  }),

  listUnread: asyncHandler(async (req: Request, res: Response) => {
    const result = notificationService.listNotifications(
      req.user!.id,
      req.query as unknown as ListNotificationsQuery,
      true
    );
    sendSuccess(res, result, "Unread notifications retrieved successfully.");
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const notification = notificationService.getNotificationById(
      req.user!.id,
      Number(req.params.id)
    );
    sendSuccess(res, notification, "Notification retrieved successfully.");
  }),

  markAsRead: asyncHandler(async (req: Request, res: Response) => {
    const notification = notificationService.markAsRead(
      req.user!.id,
      Number(req.params.id)
    );
    sendSuccess(res, notification, "Notification marked as read.");
  }),

  markAllAsRead: asyncHandler(async (req: Request, res: Response) => {
    const result = notificationService.markAllAsRead(req.user!.id);
    sendSuccess(res, result, "All notifications marked as read.");
  }),
};
