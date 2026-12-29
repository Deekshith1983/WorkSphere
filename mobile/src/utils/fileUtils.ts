export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_ATTACHMENTS_PER_UPLOAD = 5;

export function inferImageMimeType(
  uri: string,
  providedMime?: string | null
): string {
  const normalized = providedMime?.toLowerCase();
  if (normalized && ALLOWED_IMAGE_MIME_TYPES.has(normalized)) {
    return normalized === "image/jpg" ? "image/jpeg" : normalized;
  }

  const lower = uri.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

export function inferFileName(
  uri: string,
  providedName?: string | null,
  mimeType = "image/jpeg"
): string {
  if (providedName && providedName.trim().length > 0) {
    return providedName.trim();
  }
  const segment = uri.split("/").pop()?.split("?")[0];
  if (segment && segment.includes(".")) return segment;

  const ext =
    mimeType === "image/png"
      ? "png"
      : mimeType === "image/webp"
        ? "webp"
        : "jpg";
  return `task-photo-${Date.now()}.${ext}`;
}

export function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "Size unknown";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateTaskImage(options: {
  mimeType: string;
  fileSize?: number | null;
}): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(options.mimeType.toLowerCase())) {
    return "Only JPEG, PNG, and WebP images are supported by the server.";
  }
  if (
    typeof options.fileSize === "number" &&
    options.fileSize > MAX_IMAGE_SIZE_BYTES
  ) {
    return `Image exceeds the 5 MB limit (${formatFileSize(options.fileSize)}).`;
  }
  return null;
}
