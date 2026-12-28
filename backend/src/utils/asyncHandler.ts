import type { NextFunction, Request, RequestHandler, Response } from "express";

/**
 * Wraps async route handlers/controllers so rejected promises are forwarded
 * to the centralized Express error-handling middleware.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
