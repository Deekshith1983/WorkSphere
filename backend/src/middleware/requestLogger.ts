import type { NextFunction, Request, Response } from "express";

/**
 * Logs HTTP method, path, response status, and duration without logging bodies
 * or sensitive headers.
 */
export function requestLogger(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const start = Date.now();
  res.on("finish", () => {
    const durationMs = Date.now() - start;
    console.log(
      `${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs}ms`
    );
  });
  next();
}
