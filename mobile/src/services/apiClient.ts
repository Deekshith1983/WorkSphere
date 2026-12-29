import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

import { ENV } from "../config/env";
import type { ApiErrorResponse } from "../types";
import { ApiError } from "./apiError";
import { tokenStorage } from "./tokenStorage";

type UnauthorizedHandler = (error: ApiError) => void;

let onUnauthorized: UnauthorizedHandler | null = null;

/**
 * Registers a single global handler invoked on 401 responses
 * (expired, revoked, or invalid session) so logout logic isn't duplicated.
 */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorized = handler;
}

function getFallbackMessage(statusCode: number): string {
  switch (statusCode) {
    case 400:
      return "Invalid request. Please check your input.";
    case 401:
      return "Your session has expired. Please log in again.";
    case 403:
      return "You do not have permission to perform this action.";
    case 404:
      return "The requested resource was not found.";
    case 409:
      return "This action conflicts with existing data.";
    case 422:
      return "Validation failed. Please review your input.";
    case 429:
      return "Too many attempts. Please try again later.";
    case 500:
    case 502:
    case 503:
      return "Server is currently unavailable. Please try again shortly.";
    default:
      return "Something went wrong. Please try again.";
  }
}

export const apiClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  timeout: ENV.API_TIMEOUT_MS,
  headers: {
    Accept: "application/json",
  },
});

apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const isFormData = config.data instanceof FormData;
    if (!isFormData && !config.headers.has("Content-Type")) {
      config.headers.set("Content-Type", "application/json");
    }

    const token = await tokenStorage.getAccessToken();
    if (token) {
      config.headers.set("Authorization", `Bearer ${token}`);
    }

    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<Partial<ApiErrorResponse>>) => {
    // Request timeout
    if (error.code === "ECONNABORTED") {
      return Promise.reject(
        new ApiError({
          statusCode: 0,
          code: "REQUEST_TIMEOUT",
          message: "Request timed out. Please check your connection and try again.",
          isTimeout: true,
        })
      );
    }

    // Network failure / server unreachable
    if (!error.response) {
      return Promise.reject(
        new ApiError({
          statusCode: 0,
          code: "NETWORK_ERROR",
          message: "Unable to reach the WorkSphere server. Check your internet connection.",
          isNetworkError: true,
        })
      );
    }

    const statusCode = error.response.status;
    const payload = error.response.data?.error;

    const apiError = new ApiError({
      statusCode,
      code: payload?.code ?? `HTTP_${statusCode}`,
      message: payload?.message ?? getFallbackMessage(statusCode),
      details: payload?.details,
    });

    if (statusCode === 401 && onUnauthorized) {
      onUnauthorized(apiError);
    }

    return Promise.reject(apiError);
  }
);
