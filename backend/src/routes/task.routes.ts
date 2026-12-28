import { Router } from "express";

import { taskController } from "../controllers/task.controller";
import { authenticate, authorizeRoles } from "../middleware/auth";
import { taskImageUpload } from "../middleware/upload";
import { validateRequest } from "../middleware/validate";
import {
  assignTaskSchema,
  createTaskSchema,
  listTasksQuerySchema,
  myTasksQuerySchema,
  progressUpdateSchema,
  rejectionDecisionSchema,
  rejectionRequestSchema,
  reviewTaskSchema,
  taskIdParamsSchema,
  updateTaskSchema,
} from "../validators/task.validator";

const router = Router();

router.use(authenticate);

// Employee list route must be registered before /:id
router.get(
  "/my-tasks",
  authorizeRoles("employee"),
  validateRequest({ query: myTasksQuerySchema }),
  taskController.myTasks
);

// Admin task creation & listing
router.post(
  "/",
  authorizeRoles("admin"),
  validateRequest({ body: createTaskSchema }),
  taskController.create
);

router.get(
  "/",
  authorizeRoles("admin"),
  validateRequest({ query: listTasksQuerySchema }),
  taskController.list
);

// Shared task details & history (ownership enforced in service)
router.get(
  "/:id",
  validateRequest({ params: taskIdParamsSchema }),
  taskController.getById
);

router.get(
  "/:id/updates",
  validateRequest({ params: taskIdParamsSchema }),
  taskController.getUpdates
);

// Admin management routes
router.put(
  "/:id",
  authorizeRoles("admin"),
  validateRequest({ params: taskIdParamsSchema, body: updateTaskSchema }),
  taskController.update
);

router.patch(
  "/:id/assign",
  authorizeRoles("admin"),
  validateRequest({ params: taskIdParamsSchema, body: assignTaskSchema }),
  taskController.assign
);

router.patch(
  "/:id/rejection-decision",
  authorizeRoles("admin"),
  validateRequest({
    params: taskIdParamsSchema,
    body: rejectionDecisionSchema,
  }),
  taskController.decideRejection
);

router.patch(
  "/:id/review",
  authorizeRoles("admin"),
  validateRequest({ params: taskIdParamsSchema, body: reviewTaskSchema }),
  taskController.review
);

// Employee lifecycle routes
router.patch(
  "/:id/accept",
  authorizeRoles("employee"),
  validateRequest({ params: taskIdParamsSchema }),
  taskController.accept
);

router.post(
  "/:id/rejection-request",
  authorizeRoles("employee"),
  validateRequest({
    params: taskIdParamsSchema,
    body: rejectionRequestSchema,
  }),
  taskController.requestRejection
);

router.patch(
  "/:id/start",
  authorizeRoles("employee"),
  validateRequest({ params: taskIdParamsSchema }),
  taskController.start
);

router.post(
  "/:id/updates",
  authorizeRoles("employee"),
  validateRequest({ params: taskIdParamsSchema, body: progressUpdateSchema }),
  taskController.addUpdate
);

router.post(
  "/:id/attachments",
  authorizeRoles("employee"),
  validateRequest({ params: taskIdParamsSchema }),
  taskImageUpload.array("photos", 5),
  taskController.uploadAttachments
);

router.post(
  "/:id/submit",
  authorizeRoles("employee"),
  validateRequest({ params: taskIdParamsSchema }),
  taskController.submit
);

export default router;
