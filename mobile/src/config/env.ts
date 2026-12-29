/**
 * Application runtime configuration.
 * Replace the default URL with EXPO_PUBLIC_API_BASE_URL when connecting to a device.
 */
export const ENV = {
  API_BASE_URL:
    process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:3000/api/v1",
} as const;
