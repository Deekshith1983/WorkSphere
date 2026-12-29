/**
 * Runtime environment configuration for the WorkSphere mobile app.
 * Set EXPO_PUBLIC_API_BASE_URL in mobile/.env using your machine's LAN IP
 * during physical device testing (never localhost/127.0.0.1 on a phone).
 */
export const ENV = {
  API_BASE_URL:
    process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://172.19.101.81:5000/api/v1",
  API_TIMEOUT_MS: Number(process.env.EXPO_PUBLIC_API_TIMEOUT_MS ?? 15_000),
} as const;
