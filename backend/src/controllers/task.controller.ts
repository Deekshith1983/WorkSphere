import type { Request, Response } from "express";

import { taskService } from "../services/task.service";
import { sendSuccess } from "../utils/apiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import type {
  AssignTaskInput,
  CreateTaskInput,
  ListTasksQuery,
  MyTasksQuery,
  ProgressUpdateInput,
  RejectionDecisionInput,
  RejectionRequestInput,
  ReviewTaskInput,
  UpdateTaskInput,
} from "../validators/task.validator";

export const taskController = {
  create: asyncHandler(async (req: Request, res: Response) => {
    const task = taskService.createTask(req.user!.id, req.body as CreateTaskInput);
    sendSuccess(res, task, "Task created successfully.", 201);
  }),

  list: asyncHandler(async (req: Request, res: Response) => {
    const result = taskService.listTasks(req.query as unknown as ListTasksQuery);
    sendSuccess(res, result, "Tasks retrieved successfully.");
  }),

  myTasks: asyncHandler(async (req: Request, res: Response) => {
    const result = taskService.listMyTasks(
      req.user!.id,
      req.query as unknown as MyTasksQuery
    );
    sendSuccess(res, result, "My tasks retrieved successfully.");
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const task = taskService.getTaskDetails(Number(req.params.id), req.user!);
    sendSuccess(res, task, "Task details retrieved successfully.");
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const task = taskService.updateTask(
      Number(req.params.id),
      req.body as UpdateTaskInput
    );
    sendSuccess(res, task, "Task updated successfully.");
  }),

  assign: asyncHandler(async (req: Request, res: Response) => {
    const task = taskService.assignTask(
      Number(req.params.id),
      req.user!.id,
      req.body as AssignTaskInput
    );
    sendSuccess(res, task, "Task assignment updated successfully.");
  }),

  accept: asyncHandler(async (req: Request, res: Response) => {
    const task = taskService.acceptTask(Number(req.params.id), req.user!.id);
    sendSuccess(res, task, "Task accepted successfully.");
  }),

  requestRejection: asyncHandler(async (req: Request, res: Response) => {
    const task = taskService.requestRejection(
      Number(req.params.id),
      req.user!.id,
      req.body as RejectionRequestInput
    );
    sendSuccess(
      res,
      task,
      "Rejection request submitted for Admin review."
    );
  }),

  decideRejection: asyncHandler(async (req: Request, res: Response) => {
    const task = taskService.decideRejection(
      Number(req.params.id),
      req.user!.id,
      req.body as RejectionDecisionInput
    );
    sendSuccess(res, task, "Rejection decision recorded successfully.");
  }),

  start: asyncHandler(async (req: Request, res: Response) => {
    const task = taskService.startTask(Number(req.params.id), req.user!.id);
    sendSuccess(res, task, "Task started successfully.");
  }),

  addUpdate: asyncHandler(async (req: Request, res: Response) => {
    const updates = taskService.addProgressUpdate(
      Number(req.params.id),
      req.user!.id,
      req.body as ProgressUpdateInput
    );
    sendSuccess(res, updates, "Progress update added successfully.", 201);
  }),

  uploadAttachments: asyncHandler(async (req: Request, res: Response) => {
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    const attachments = taskService.addAttachments(
      Number(req.params.id),
      req.user!.id,
      files
    );
    sendSuccess(res, attachments, "Attachments uploaded successfully.", 201);
  }),

  submit: asyncHandler(async (req: Request, res: Response) => {
    const note =
      typeof req.body?.note === "string" ? req.body.note.trim() : undefined;
    const task = taskService.submitTask(
      Number(req.params.id),
      req.user!.id,
      note
    );
    sendSuccess(res, task, "Work submitted for Admin review.");
  }),

  review: asyncHandler(async (req: Request, res: Response) => {
    const task = taskService.reviewTask(
      Number(req.params.id),
      req.user!.id,
      req.body as ReviewTaskInput
    );
    sendSuccess(res, task, "Task review recorded successfully.");
  }),

  getUpdates: asyncHandler(async (req: Request, res: Response) => {
    const updates = taskService.getTaskUpdates(
      Number(req.params.id),
      req.user!
    );
    sendSuccess(res, updates, "Task history retrieved successfully.");
  }),
};
