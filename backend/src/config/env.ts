import dotenv from "dotenv";

dotenv.config();

const rawOrigins = process.env.CORS_ORIGINS ?? "";

export const env = {
  PORT: Number(process.env.PORT ?? 3000),
  NODE_ENV: process.env.NODE_ENV ?? "development",
  DATABASE_PATH: process.env.DATABASE_PATH ?? "data/worksphere.db",
  JWT_SECRET: process.env.JWT_SECRET ?? "dev-jwt-secret-change-in-production",
  JWT_REFRESH_SECRET:
    process.env.JWT_REFRESH_SECRET ?? "dev-refresh-secret-change-in-production",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? "1d",
  BCRYPT_SALT_ROUNDS: Number(process.env.BCRYPT_SALT_ROUNDS ?? 10),
  UPLOAD_DIR: process.env.UPLOAD_DIR ?? "uploads",
  JSON_BODY_LIMIT: process.env.JSON_BODY_LIMIT ?? "1mb",
  CORS_ORIGINS: rawOrigins
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  FIREBASE_SERVICE_ACCOUNT_PATH: process.env.FIREBASE_SERVICE_ACCOUNT_PATH ?? "",
  FIREBASE_SERVICE_ACCOUNT_JSON: process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? "",
  OFFICE_TIMEZONE: process.env.OFFICE_TIMEZONE ?? "Asia/Kolkata",
};
