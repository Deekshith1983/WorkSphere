import { Router } from "express";

import { issueController } from "../controllers/issue.controller";
import { authenticate, authorizeRoles } from "../middleware/auth";
import { issueImageUpload } from "../middleware/upload";
import { validateRequest } from "../middleware/validate";
import {
  assignIssueSchema,
  convertIssueToTaskSchema,
  createIssueSchema,
  issueIdParamsSchema,
  listIssuesQuerySchema,
  myIssuesQuerySchema,
} from "../validators/issue.validator";

const router = Router();

router.use(authenticate);

// Employee reporting & static list routes (registered before /:id)
router.post(
  "/",
  authorizeRoles("employee"),
  validateRequest({ body: createIssueSchema }),
  issueController.report
);

router.get(
  "/my-issues",
  authorizeRoles("employee"),
  validateRequest({ query: myIssuesQuerySchema }),
  issueController.myIssues
);

router.get(
  "/assigned",
  authorizeRoles("employee"),
  validateRequest({ query: myIssuesQuerySchema }),
  issueController.assigned
);

// Admin list route
router.get(
  "/",
  authorizeRoles("admin"),
  validateRequest({ query: listIssuesQuerySchema }),
  issueController.list
);

// Shared details route (ownership enforced in service)
router.get(
  "/:id",
  validateRequest({ params: issueIdParamsSchema }),
  issueController.getById
);

// Admin assignment & task conversion
router.patch(
  "/:id/assign",
  authorizeRoles("admin"),
  validateRequest({ params: issueIdParamsSchema, body: assignIssueSchema }),
  issueController.assign
);

router.post(
  "/:id/convert-to-task",
  authorizeRoles("admin"),
  validateRequest({
    params: issueIdParamsSchema,
    body: convertIssueToTaskSchema,
  }),
  issueController.convertToTask
);

// Assigned employee workflow
router.patch(
  "/:id/start",
  authorizeRoles("employee"),
  validateRequest({ params: issueIdParamsSchema }),
  issueController.start
);

router.patch(
  "/:id/complete",
  authorizeRoles("employee"),
  validateRequest({ params: issueIdParamsSchema }),
  issueController.complete
);

router.post(
  "/:id/attachments",
  authorizeRoles("employee"),
  validateRequest({ params: issueIdParamsSchema }),
  issueImageUpload.array("photos", 5),
  issueController.uploadAttachments
);

export default router;
