import { Router } from "express";

import { attendanceController } from "../controllers/attendance.controller";
import { authenticate, authorizeRoles } from "../middleware/auth";
import { attendanceSelfieUpload } from "../middleware/upload";
import { validateRequest } from "../middleware/validate";
import {
  attendanceActionSchema,
  attendanceIdParamsSchema,
  listAttendanceQuerySchema,
  myAttendanceQuerySchema,
} from "../validators/attendance.validator";

const router = Router();

router.use(authenticate);

// Employee routes (static routes registered before /:id)
router.post(
  "/check-in",
  authorizeRoles("employee"),
  attendanceSelfieUpload.single("selfie"),
  validateRequest({ body: attendanceActionSchema }),
  attendanceController.checkIn
);

router.post(
  "/check-out",
  authorizeRoles("employee"),
  attendanceSelfieUpload.single("selfie"),
  validateRequest({ body: attendanceActionSchema }),
  attendanceController.checkOut
);

router.get(
  "/my-attendance",
  authorizeRoles("employee"),
  validateRequest({ query: myAttendanceQuerySchema }),
  attendanceController.myAttendance
);

router.get("/today", authorizeRoles("employee"), attendanceController.today);

// Admin routes
router.get(
  "/",
  authorizeRoles("admin"),
  validateRequest({ query: listAttendanceQuerySchema }),
  attendanceController.list
);

router.get(
  "/employee/:id",
  authorizeRoles("admin"),
  validateRequest({
    params: attendanceIdParamsSchema,
    query: myAttendanceQuerySchema,
  }),
  attendanceController.employeeHistory
);

// Shared detail route (ownership enforced in service)
router.get(
  "/:id",
  validateRequest({ params: attendanceIdParamsSchema }),
  attendanceController.getById
);

export default router;
