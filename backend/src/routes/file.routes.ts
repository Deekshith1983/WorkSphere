import fs from "fs";
import path from "path";

import { Router } from "express";

import { env } from "../config/env";
import { authenticate } from "../middleware/auth";
import { taskRepository } from "../repositories";
import { AppError } from "../utils/appError";

const router = Router();
const uploadRoot = path.resolve(env.UPLOAD_DIR);

router.use(authenticate);

router.get("/task/:attachmentId", (req, res, next) => {
  try {
    const attachmentId = Number(req.params.attachmentId);
    if (!Number.isInteger(attachmentId) || attachmentId <= 0) {
      next(AppError.badRequest("Invalid attachment ID.", "INVALID_ID"));
      return;
    }

    const attachment = taskRepository.findAttachmentById(attachmentId);
    if (!attachment) {
      next(AppError.notFound("Attachment not found.", "ATTACHMENT_NOT_FOUND"));
      return;
    }

    const task = taskRepository.findById(attachment.task_id);
    if (!task) {
      next(AppError.notFound("Task not found.", "TASK_NOT_FOUND"));
      return;
    }

    if (req.user!.role !== "admin" && task.assigned_to !== req.user!.id) {
      next(AppError.forbidden("You do not have permission to view this file."));
      return;
    }

    const resolvedPath = path.resolve(uploadRoot, attachment.file_path);
    if (!resolvedPath.startsWith(uploadRoot + path.sep)) {
      next(AppError.forbidden("Invalid file path."));
      return;
    }

    if (!fs.existsSync(resolvedPath)) {
      next(AppError.notFound("File not found on server.", "FILE_NOT_FOUND"));
      return;
    }

    res.setHeader("Cache-Control", "private, max-age=300");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.sendFile(resolvedPath);
  } catch (error) {
    next(error);
  }
});

export default router;
