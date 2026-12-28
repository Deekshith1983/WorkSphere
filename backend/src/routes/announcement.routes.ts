import { Router } from "express";

import { announcementController } from "../controllers/announcement.controller";
import { authenticate, authorizeRoles } from "../middleware/auth";
import { validateRequest } from "../middleware/validate";
import {
  announcementIdParamsSchema,
  createAnnouncementSchema,
  listAnnouncementsQuerySchema,
  myAnnouncementsQuerySchema,
} from "../validators/announcement.validator";

const router = Router();

router.use(authenticate);

// Employee list route must be registered before /:id
router.get(
  "/my-announcements",
  authorizeRoles("employee"),
  validateRequest({ query: myAnnouncementsQuerySchema }),
  announcementController.myAnnouncements
);

// Admin creation & management listing
router.post(
  "/",
  authorizeRoles("admin"),
  validateRequest({ body: createAnnouncementSchema }),
  announcementController.create
);

router.get(
  "/",
  authorizeRoles("admin"),
  validateRequest({ query: listAnnouncementsQuerySchema }),
  announcementController.list
);

// Shared detail route (recipient check enforced in service)
router.get(
  "/:id",
  validateRequest({ params: announcementIdParamsSchema }),
  announcementController.getById
);

export default router;
