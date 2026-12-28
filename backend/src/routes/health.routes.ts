import { Router } from "express";

import { db } from "../db";
import { sendError, sendSuccess } from "../utils/apiResponse";

const router = Router();

router.get("/", (_req, res) => {
  try {
    db.prepare("SELECT 1").get();
    sendSuccess(
      res,
      {
        status: "ok",
        service: "worksphere-backend",
        database: "connected",
      },
      "Backend and database are healthy."
    );
  } catch {
    sendError(
      res,
      503,
      "DATABASE_UNAVAILABLE",
      "Backend is running, but the database is unavailable."
    );
  }
});

export default router;
