import { ENV } from "../config/env";

/**
 * Application-wide constants (UPPER_SNAKE_CASE).
 * Feature-specific constants should live inside their feature folder.
 */
export const API_BASE_URL = ENV.API_BASE_URL;
export const API_TIMEOUT_MS = 15_000;
