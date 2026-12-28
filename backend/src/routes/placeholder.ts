import { Router } from "express";

import { AppError } from "../utils/appError";

function createPlaceholderRouter(moduleName: string): Router {
  const router = Router();
  router.all("*", (_req, _res, next) => {
    next(
      AppError.notImplemented(`${moduleName} endpoints are not implemented yet.`)
    );
  });
  return router;
}

export default createPlaceholderRouter;
