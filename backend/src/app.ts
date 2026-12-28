import cors from "cors";
import express, { NextFunction, Request, Response } from "express";

import { db } from "./db";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/v1/health", (_req: Request, res: Response, next: NextFunction) => {
  try {
    db.prepare("SELECT 1").get();
    res.json({
      status: "ok",
      service: "worksphere-backend",
      database: "connected",
    });
  } catch (error) {
    next(error);
  }
});

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "Route not found",
    },
  });
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "Internal server error",
    },
  });
});

export default app;
