import crypto from "crypto";
import fs from "fs";
import path from "path";

import multer from "multer";

import { env } from "../config/env";
import { AppError } from "../utils/appError";

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function createImageUploader(subfolder: string) {
  const targetDir = path.resolve(env.UPLOAD_DIR, subfolder);
  fs.mkdirSync(targetDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(targetDir, { recursive: true });
      cb(null, targetDir);
    },
    filename: (_req, file, cb) => {
      const ext = ALLOWED_MIME_TO_EXT[file.mimetype.toLowerCase()] ?? ".jpg";
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  });

  return multer({
    storage,
    limits: {
      fileSize: MAX_FILE_SIZE_BYTES,
      files: 5,
    },
    fileFilter: (_req, file, cb) => {
      if (!ALLOWED_MIME_TO_EXT[file.mimetype.toLowerCase()]) {
        cb(
          AppError.badRequest(
            "Only JPEG, PNG, and WebP images are allowed.",
            "INVALID_FILE_TYPE"
          )
        );
        return;
      }
      cb(null, true);
    },
  });
}

export const taskImageUpload = createImageUploader("tasks");
export const attendanceSelfieUpload = createImageUploader("attendance");
export const issueImageUpload = createImageUploader("issues");
