import type { NextFunction, Request, RequestHandler, Response } from "express";

import { AppError } from "../utils/appError";

interface Bucket {
  count: number;
  resetAt: number;
}

/**
 * Simple in-memory rate limiter for protecting authentication endpoints
 * against excessive login attempts.
 */
export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  message?: string;
}): RequestHandler {
  const buckets = new Map<string, Bucket>();

  return (req: Request, _res: Response, next: NextFunction) => {
    const key = req.ip ?? req.socket.remoteAddress ?? "unknown";
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || now >= existing.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }

    if (existing.count >= options.maxRequests) {
      next(
        new AppError(
          429,
          "TOO_MANY_REQUESTS",
          options.message ?? "Too many attempts. Please try again later."
        )
      );
      return;
    }

    existing.count += 1;
    next();
  };
}
