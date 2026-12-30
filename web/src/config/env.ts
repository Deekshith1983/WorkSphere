export type AppEnvironment = "development" | "production" | "staging";

function resolveAppEnv(raw: string | undefined): AppEnvironment {
  if (raw === "production" || raw === "staging") {
    return raw;
  }
  return "development";
}

export const env = {
  appName: import.meta.env.VITE_APP_NAME?.trim() || "WorkSphere Admin",
  appEnv: resolveAppEnv(import.meta.env.VITE_APP_ENV),
  apiBaseUrl: (
    import.meta.env.VITE_API_BASE_URL?.trim() || "http://localhost:5000/api/v1"
  ).replace(/\/+$/, ""),
  apiTimeoutMs: Number(import.meta.env.VITE_API_TIMEOUT_MS ?? 15_000),
} as const;
