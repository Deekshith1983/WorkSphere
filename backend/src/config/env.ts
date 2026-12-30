import path from "path";

import dotenv from "dotenv";

// Resolve relative to the backend root directory (works for both src/config and dist/config)
const BACKEND_ROOT = path.resolve(__dirname, "../..");

dotenv.config({ path: path.resolve(BACKEND_ROOT, ".env") });

const rawOrigins = process.env.CORS_ORIGINS ?? "";

function resolveFromBackendRoot(rawPath: string): string {
  return path.isAbsolute(rawPath) ? rawPath : path.resolve(BACKEND_ROOT, rawPath);
}

export const env = {
  PORT: Number(process.env.PORT ?? 3000),
  NODE_ENV: process.env.NODE_ENV ?? "development",
  DATABASE_PATH: resolveFromBackendRoot(
    process.env.DATABASE_PATH ?? "data/worksphere.db"
  ),
  JWT_SECRET: process.env.JWT_SECRET ?? "dev-jwt-secret-change-in-production",
  JWT_REFRESH_SECRET:
    process.env.JWT_REFRESH_SECRET ?? "dev-refresh-secret-change-in-production",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? "1d",
  BCRYPT_SALT_ROUNDS: Number(process.env.BCRYPT_SALT_ROUNDS ?? 10),
  UPLOAD_DIR: resolveFromBackendRoot(process.env.UPLOAD_DIR ?? "uploads"),
  JSON_BODY_LIMIT: process.env.JSON_BODY_LIMIT ?? "1mb",
  CORS_ORIGINS: rawOrigins
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  FIREBASE_SERVICE_ACCOUNT_PATH: process.env.FIREBASE_SERVICE_ACCOUNT_PATH ?? "",
  FIREBASE_SERVICE_ACCOUNT_JSON: process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? "",
  OFFICE_TIMEZONE: process.env.OFFICE_TIMEZONE ?? "Asia/Kolkata",
  SMTP_HOST: process.env.SMTP_HOST ?? "",
  SMTP_PORT: Number(process.env.SMTP_PORT ?? 587),
  SMTP_SECURE: process.env.SMTP_SECURE === "true",
  SMTP_USER: process.env.SMTP_USER ?? "",
  SMTP_PASS: process.env.SMTP_PASS ?? "",
  EMAIL_FROM: process.env.EMAIL_FROM ?? "WorkSphere <no-reply@worksphere.io>",
  WEB_APP_URL: (process.env.WEB_APP_URL ?? "http://localhost:5173").replace(/\/+$/, ""),
  MOBILE_APP_SCHEME: process.env.MOBILE_APP_SCHEME ?? "worksphere",
};
