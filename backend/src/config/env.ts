import dotenv from "dotenv";

dotenv.config();

export const env = {
  PORT: Number(process.env.PORT ?? 3000),
  NODE_ENV: process.env.NODE_ENV ?? "development",
  DATABASE_PATH: process.env.DATABASE_PATH ?? "data/worksphere.db",
  JWT_SECRET: process.env.JWT_SECRET ?? "dev-jwt-secret-change-in-production",
  JWT_REFRESH_SECRET:
    process.env.JWT_REFRESH_SECRET ?? "dev-refresh-secret-change-in-production",
  UPLOAD_DIR: process.env.UPLOAD_DIR ?? "uploads",
};
