import type { AxiosProgressEvent } from "axios";

import type { ApiSuccessResponse } from "../types";
import { apiClient } from "./apiClient";

export interface UploadFileInput {
  uri: string;
  name: string;
  mimeType: string;
}

export interface MultipartUploadOptions {
  endpoint: string;
  fieldName: string;
  files: UploadFileInput[];
  fields?: Record<string, string | number | boolean>;
  onProgress?: (percent: number) => void;
}

/**
 * Reusable multipart/form-data upload helper for task proof photos,
 * issue attachments, and employee profile photos.
 */
export async function uploadMultipart<T>({
  endpoint,
  fieldName,
  files,
  fields,
  onProgress,
}: MultipartUploadOptions): Promise<ApiSuccessResponse<T>> {
  const formData = new FormData();

  if (fields) {
    for (const [key, value] of Object.entries(fields)) {
      formData.append(key, String(value));
    }
  }

  for (const file of files) {
    formData.append(fieldName, {
      uri: file.uri,
      name: file.name,
      type: file.mimeType,
    } as unknown as Blob);
  }

  const response = await apiClient.post<ApiSuccessResponse<T>>(
    endpoint,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      onUploadProgress: (event: AxiosProgressEvent) => {
        if (onProgress && event.total) {
          onProgress(Math.round((event.loaded * 100) / event.total));
        }
      },
    }
  );

  return response.data;
}
