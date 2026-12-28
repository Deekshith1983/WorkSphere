import type { NextFunction, Request, Response } from "express";

import { AppError } from "../utils/appError";

const BODY_METHODS = new Set(["POST", "PUT", "PATCH"]);
const ALLOWED_TYPES = [
  "application/json",
  "application/x-www-form-urlencoded",
  "multipart/form-data",
];

/**
 * Rejects unsupported Content-Type headers for body-bearing HTTP requests.
 * Requests with no body (e.g. POST /tasks/:id/accept) pass through cleanly.
 */
export function checkContentType(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (!BODY_METHODS.has(req.method)) {
    next();
    return;
  }

  const contentLength = Number(req.headers["content-length"] ?? 0);
  const hasTransferEncoding = req.headers["transfer-encoding"] !== undefined;
  const hasBody = contentLength > 0 || hasTransferEncoding;

  if (!hasBody) {
    next();
    return;
  }

  const contentType = req.headers["content-type"]?.toLowerCase() ?? "";
  const isAllowed = ALLOWED_TYPES.some((type) => contentType.startsWith(type));

  if (!isAllowed) {
    next(
      AppError.unsupportedMediaType(
        "Unsupported Content-Type. Use application/json, application/x-www-form-urlencoded, or multipart/form-data."
      )
    );
    return;
  }

  next();
}
