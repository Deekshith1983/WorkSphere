import fs from "fs";

import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodTypeAny } from "zod";

export interface ValidationSchemas {
  body?: ZodTypeAny;
  params?: ZodTypeAny;
  query?: ZodTypeAny;
}

/**
 * Validates incoming request body, route params, and query parameters against
 * Zod schemas before the request reaches the controller.
 */
export function validateRequest(schemas: ValidationSchemas): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      if (schemas.params) {
        req.params = schemas.params.parse(req.params);
      }
      if (schemas.query) {
        req.query = schemas.query.parse(req.query);
      }
      next();
    } catch (error) {
      if (req.file?.path) {
        fs.rmSync(req.file.path, { force: true });
      }
      if (Array.isArray(req.files)) {
        for (const f of req.files) {
          fs.rmSync(f.path, { force: true });
        }
      }
      next(error);
    }
  };
}
