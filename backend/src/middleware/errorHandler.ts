import type { NextFunction, Request, Response } from "express";
import { MulterError } from "multer";
import { ZodError } from "zod";

import { env } from "../config/env";
import { DatabaseError } from "../db/errors";
import { sendError } from "../utils/apiResponse";
import { AppError } from "../utils/appError";

interface BodyParserError extends Error {
  status?: number;
  type?: string;
}

export function notFoundHandler(
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  sendError(res, 404, "NOT_FOUND", `Route not found: ${req.method} ${req.originalUrl}`);
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // 1. Zod request validation errors
  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    sendError(res, 400, "VALIDATION_ERROR", "Request validation failed.", details);
    return;
  }

  // 2. Application errors (auth, authorization, validation, not found, etc.)
  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.code, err.message, err.details);
    return;
  }

  // 3. Mapped SQLite / database layer errors
  if (err instanceof DatabaseError) {
    sendError(res, err.statusCode, err.code, err.message);
    return;
  }

  // 3.5 Multer upload errors
  if (err instanceof MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      sendError(res, 400, "FILE_TOO_LARGE", "Uploaded file exceeds the 5 MB size limit.");
      return;
    }
    if (err.code === "LIMIT_FILE_COUNT") {
      sendError(res, 400, "TOO_MANY_FILES", "Maximum 5 images can be uploaded at once.");
      return;
    }
    sendError(res, 400, "UPLOAD_ERROR", err.message);
    return;
  }

  // 4. Express body-parser errors (malformed JSON / payload too large)
  const parserErr = err as BodyParserError;
  if (parserErr.type === "entity.parse.failed" || (parserErr instanceof SyntaxError && parserErr.status === 400)) {
    sendError(res, 400, "INVALID_JSON", "Malformed JSON request body.");
    return;
  }
  if (parserErr.type === "entity.too.large" || parserErr.status === 413) {
    sendError(res, 413, "PAYLOAD_TOO_LARGE", "Request body exceeds the allowed size limit.");
    return;
  }

  // 5. Unexpected server errors (never expose internals/stack in production)
  if (env.NODE_ENV !== "production") {
    console.error(err);
  } else {
    console.error(err.name, err.message);
  }

  sendError(res, 500, "INTERNAL_ERROR", "Internal server error.");
}
