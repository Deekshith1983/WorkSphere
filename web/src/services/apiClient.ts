import axios, { type AxiosHeaders } from "axios";

import { env } from "../config/env";
import { normalizeApiError, type ApiError } from "./apiError";

type TokenProvider = () => string | null;
type UnauthorizedHandler = (error: ApiError) => void;

let tokenProvider: TokenProvider = () => null;
let unauthorizedHandler: UnauthorizedHandler | null = null;

/**
 * Registers the active token getter (wired in the Auth step).
 * Keeps the HTTP client decoupled from auth state management.
 */
export function setTokenProvider(provider: TokenProvider): void {
  tokenProvider = provider;
}

/**
 * Registers a single global handler for 401 unauthorized responses.
 */
export function setUnauthorizedHandler(handler: UnauthorizedHandler): void {
  unauthorizedHandler = handler;
}

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: env.apiTimeoutMs,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = tokenProvider();
  const headers = config.headers as AxiosHeaders;

  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  // Let the browser automatically assign the multipart boundary for FormData
  if (typeof FormData !== "undefined" && config.data instanceof FormData) {
    headers.delete("Content-Type");
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const normalized = normalizeApiError(error);

    if (normalized.statusCode === 401 && unauthorizedHandler) {
      unauthorizedHandler(normalized);
    }

    return Promise.reject(normalized);
  }
);
