import cors from "cors";
import express from "express";

import { env } from "./config/env";
import { checkContentType } from "./middleware/contentType";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { requestLogger } from "./middleware/requestLogger";
import { securityHeaders } from "./middleware/securityHeaders";
import apiRouter from "./routes";

const app = express();

// Hide Express signature header
app.disable("x-powered-by");

// Global security, logging, and CORS middleware
app.use(securityHeaders);
app.use(requestLogger);
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no Origin header (React Native, curl, server-to-server)
      if (!origin) {
        callback(null, true);
        return;
      }
      if (env.CORS_ORIGINS.length === 0 || env.CORS_ORIGINS.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// Content-type check and bounded body parsers
app.use(checkContentType);
app.use(express.json({ limit: env.JSON_BODY_LIMIT }));
app.use(express.urlencoded({ extended: true, limit: env.JSON_BODY_LIMIT }));

// Versioned API routes
app.use("/api/v1", apiRouter);

// 404 and centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
