import { Router } from "express";

import { reportController } from "../controllers/report.controller";
import { authenticate, authorizeRoles } from "../middleware/auth";
import { validateRequest } from "../middleware/validate";
import { baseReportQuerySchema } from "../validators/report.validator";

const router = Router();

router.use(authenticate, authorizeRoles("admin"));

router.get("/overview", reportController.dashboardOverview);
router.get("/attendance-summary", reportController.dashboardAttendanceSummary);
router.get(
  "/task-summary",
  validateRequest({ query: baseReportQuerySchema }),
  reportController.dashboardTaskSummary
);

export default router;
