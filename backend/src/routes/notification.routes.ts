import { Router } from "express";

import { notificationController } from "../controllers/notification.controller";
import { authenticate } from "../middleware/auth";
import { validateRequest } from "../middleware/validate";
import {
  deviceTokenSchema,
  listNotificationsQuerySchema,
  notificationIdParamsSchema,
} from "../validators/notification.validator";

const router = Router();

router.use(authenticate);

// Device FCM token management
router.post(
  "/device-token",
  validateRequest({ body: deviceTokenSchema }),
  notificationController.registerDeviceToken
);

router.delete(
  "/device-token",
  validateRequest({ body: deviceTokenSchema }),
  notificationController.removeDeviceToken
);

// Static routes must be registered before /:id
router.get(
  "/unread",
  validateRequest({ query: listNotificationsQuerySchema }),
  notificationController.listUnread
);

router.patch("/read-all", notificationController.markAllAsRead);

// Notification list, read & details
router.get(
  "/",
  validateRequest({ query: listNotificationsQuerySchema }),
  notificationController.list
);

router.get(
  "/:id",
  validateRequest({ params: notificationIdParamsSchema }),
  notificationController.getById
);

router.patch(
  "/:id/read",
  validateRequest({ params: notificationIdParamsSchema }),
  notificationController.markAsRead
);

export default router;
