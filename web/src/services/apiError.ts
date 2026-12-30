import type { AxiosError } from "axios";

import type { ApiErrorResponse } from "../types/api";

export class ApiError extends Error {
  readonly code: string;
  readonly statusCode: number;
  readonly details?: unknown;
  readonly isNetworkError: boolean;
  readonly isTimeout: boolean;

  constructor(params: {
    message: string;
    code: string;
    statusCode: number;
    details?: unknown;
    isNetworkError?: boolean;
    isTimeout?: boolean;
  }) {
    super(params.message);
    this.name = "ApiError";
    this.code = params.code;
    this.statusCode = params.statusCode;
    this.details = params.details;
    this.isNetworkError = Boolean(params.isNetworkError);
    this.isTimeout = Boolean(params.isTimeout);
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

const DEFAULT_STATUS_MESSAGES: Record<number, string> = {
  400: "Invalid request. Please check your input and try again.",
  401: "Your session has expired or is invalid. Please sign in again.",
  403: "You do not have permission to perform this action.",
  404: "The requested resource was not found.",
  409: "This action conflicts with the current record state.",
  422: "Validation failed. Please review the highlighted fields.",
  429: "Too many requests. Please wait a moment and try again.",
  500: "Internal server error. Please try again later.",
  503: "Server is temporarily unavailable. Please try again shortly.",
};

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  const axiosErr = error as AxiosError<ApiErrorResponse>;

  if (axiosErr?.code === "ECONNABORTED") {
    return new ApiError({
      message: "Request timed out. Please verify the backend is responding.",
      code: "REQUEST_TIMEOUT",
      statusCode: 0,
      isTimeout: true,
    });
  }

  if (axiosErr?.isAxiosError && !axiosErr.response) {
    return new ApiError({
      message:
        "Unable to reach the WorkSphere server. Check that the backend is running and CORS allows this origin.",
      code: "NETWORK_ERROR",
      statusCode: 0,
      isNetworkError: true,
    });
  }

  const statusCode = axiosErr?.response?.status ?? 0;
  const payload = axiosErr?.response?.data;

  if (payload && payload.success === false && payload.error) {
    return new ApiError({
      message:
        payload.error.message ||
        DEFAULT_STATUS_MESSAGES[statusCode] ||
        "An unexpected error occurred.",
      code: payload.error.code || `HTTP_${statusCode}`,
      statusCode: payload.error.statusCode ?? statusCode,
      details: payload.error.details,
    });
  }

  return new ApiError({
    message:
      DEFAULT_STATUS_MESSAGES[statusCode] ||
      (error instanceof Error ? error.message : "An unexpected error occurred."),
    code: statusCode ? `HTTP_${statusCode}` : "UNKNOWN_ERROR",
    statusCode,
  });
}
