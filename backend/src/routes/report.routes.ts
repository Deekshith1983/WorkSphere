import { Router } from "express";

import { reportController } from "../controllers/report.controller";
import { authenticate, authorizeRoles } from "../middleware/auth";
import { validateRequest } from "../middleware/validate";
import {
  attendanceReportQuerySchema,
  baseReportQuerySchema,
  issueReportQuerySchema,
  reportEmployeeIdParamsSchema,
  taskReportQuerySchema,
} from "../validators/report.validator";

const router = Router();

router.use(authenticate, authorizeRoles("admin"));

router.get(
  "/employees",
  validateRequest({ query: baseReportQuerySchema }),
  reportController.employeesReport
);

router.get(
  "/employees/:id",
  validateRequest({
    params: reportEmployeeIdParamsSchema,
    query: baseReportQuerySchema,
  }),
  reportController.employeeReportById
);

router.get(
  "/tasks",
  validateRequest({ query: taskReportQuerySchema }),
  reportController.tasksReport
);

router.get(
  "/attendance",
  validateRequest({ query: attendanceReportQuerySchema }),
  reportController.attendanceReport
);

router.get(
  "/issues",
  validateRequest({ query: issueReportQuerySchema }),
  reportController.issuesReport
);

export default router;
