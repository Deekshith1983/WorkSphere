import fs from "fs";
import path from "path";

import { Router, type Response, type NextFunction } from "express";

import { env } from "../config/env";
import { authenticate } from "../middleware/auth";
import {
  attendanceRepository,
  issueRepository,
  taskRepository,
} from "../repositories";
import { AppError } from "../utils/appError";

const router = Router();
const uploadRoot = path.resolve(env.UPLOAD_DIR);

function sendProtectedFile(
  relativePath: string,
  res: Response,
  next: NextFunction
): void {
  const resolvedPath = path.resolve(uploadRoot, relativePath);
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
}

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

    sendProtectedFile(attachment.file_path, res, next);
  } catch (error) {
    next(error);
  }
});

router.get("/attendance-checkin/:attendanceId", (req, res, next) => {
  try {
    const attendanceId = Number(req.params.attendanceId);
    if (!Number.isInteger(attendanceId) || attendanceId <= 0) {
      next(AppError.badRequest("Invalid attendance ID.", "INVALID_ID"));
      return;
    }

    const record = attendanceRepository.findById(attendanceId);
    if (!record || !record.check_in_selfie_path) {
      next(AppError.notFound("Check-in selfie not found.", "FILE_NOT_FOUND"));
      return;
    }

    if (req.user!.role !== "admin" && record.user_id !== req.user!.id) {
      next(AppError.forbidden("You do not have permission to view this selfie."));
      return;
    }

    sendProtectedFile(record.check_in_selfie_path, res, next);
  } catch (error) {
    next(error);
  }
});

router.get("/attendance-checkout/:attendanceId", (req, res, next) => {
  try {
    const attendanceId = Number(req.params.attendanceId);
    if (!Number.isInteger(attendanceId) || attendanceId <= 0) {
      next(AppError.badRequest("Invalid attendance ID.", "INVALID_ID"));
      return;
    }

    const record = attendanceRepository.findById(attendanceId);
    if (!record || !record.check_out_selfie_path) {
      next(AppError.notFound("Check-out selfie not found.", "FILE_NOT_FOUND"));
      return;
    }

    if (req.user!.role !== "admin" && record.user_id !== req.user!.id) {
      next(AppError.forbidden("You do not have permission to view this selfie."));
      return;
    }

    sendProtectedFile(record.check_out_selfie_path, res, next);
  } catch (error) {
    next(error);
  }
});

router.get("/issue/:attachmentId", (req, res, next) => {
  try {
    const attachmentId = Number(req.params.attachmentId);
    if (!Number.isInteger(attachmentId) || attachmentId <= 0) {
      next(AppError.badRequest("Invalid attachment ID.", "INVALID_ID"));
      return;
    }

    const attachment = issueRepository.findAttachmentById(attachmentId);
    if (!attachment) {
      next(AppError.notFound("Issue attachment not found.", "ATTACHMENT_NOT_FOUND"));
      return;
    }

    const issue = issueRepository.findById(attachment.issue_id);
    if (!issue) {
      next(AppError.notFound("Issue not found.", "ISSUE_NOT_FOUND"));
      return;
    }

    if (
      req.user!.role !== "admin" &&
      issue.reported_by !== req.user!.id &&
      issue.assigned_to !== req.user!.id
    ) {
      next(AppError.forbidden("You do not have permission to view this file."));
      return;
    }

    sendProtectedFile(attachment.file_path, res, next);
  } catch (error) {
    next(error);
  }
});

export default router;
