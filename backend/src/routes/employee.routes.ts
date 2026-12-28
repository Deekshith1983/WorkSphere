import { Router } from "express";

import { employeeController } from "../controllers/employee.controller";
import { authenticate, authorizeRoles } from "../middleware/auth";
import { profilePhotoUpload } from "../middleware/upload";
import { validateRequest } from "../middleware/validate";
import {
  createEmployeeSchema,
  employeeIdParamsSchema,
  listEmployeesQuerySchema,
  updateEmployeeSchema,
  updateEmployeeStatusSchema,
  updateMyProfileSchema,
} from "../validators/employee.validator";

const router = Router();

// All employee endpoints require authentication
router.use(authenticate);

// Self-service employee profile routes (must be registered before /:id)
router.get("/me", authorizeRoles("employee"), employeeController.getMe);
router.put(
  "/me",
  authorizeRoles("employee"),
  validateRequest({ body: updateMyProfileSchema }),
  employeeController.updateMe
);
router.post(
  "/me/profile-photo",
  authorizeRoles("employee"),
  profilePhotoUpload.single("photo"),
  employeeController.uploadMyProfilePhoto
);
router.delete(
  "/me/profile-photo",
  authorizeRoles("employee"),
  employeeController.deleteMyProfilePhoto
);

// Admin-only employee management routes
router.post(
  "/",
  authorizeRoles("admin"),
  validateRequest({ body: createEmployeeSchema }),
  employeeController.create
);

router.get(
  "/",
  authorizeRoles("admin"),
  validateRequest({ query: listEmployeesQuerySchema }),
  employeeController.list
);

router.get(
  "/:id",
  authorizeRoles("admin"),
  validateRequest({ params: employeeIdParamsSchema }),
  employeeController.getById
);

router.put(
  "/:id",
  authorizeRoles("admin"),
  validateRequest({ params: employeeIdParamsSchema, body: updateEmployeeSchema }),
  employeeController.update
);

router.patch(
  "/:id/status",
  authorizeRoles("admin"),
  validateRequest({
    params: employeeIdParamsSchema,
    body: updateEmployeeStatusSchema,
  }),
  employeeController.updateStatus
);

router.post(
  "/:id/reset-device",
  authorizeRoles("admin"),
  validateRequest({ params: employeeIdParamsSchema }),
  employeeController.resetDevice
);

export default router;
