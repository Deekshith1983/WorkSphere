# WorkSphere Admin Web — API Integration Layer (Phase 4, Step 4)

> **Date:** 2026-12-30  
> **Backend Base URL:** `http://localhost:5000/api/v1` (dev) · CORS already allows `http://localhost:5173`.

## 1. Centralized HTTP Client (`src/services/apiClient.ts`)
- Single Axios instance using `env.apiBaseUrl` and `env.apiTimeoutMs` (`15000ms` default).
- Request interceptor:
  - Attaches `Authorization: Bearer <token>` via pluggable `setTokenProvider(fn)` (wired during Admin Auth).
  - Deletes `Content-Type` automatically for `FormData` so browsers set the multipart boundary.
- Response interceptor:
  - Normalizes all errors through `normalizeApiError()` (`src/services/apiError.ts`).
  - Invokes pluggable `setUnauthorizedHandler(fn)` on `401` responses.

## 2. Error Normalization (`src/services/apiError.ts`)
- Handles exact backend format `{ success: false, error: { code, message, statusCode, details? } }`.
- Handles HTTP `400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`, `503`, timeouts (`REQUEST_TIMEOUT`), and network failures (`NETWORK_ERROR`).

## 3. TanStack Query (`src/services/queryClient.ts`)
- `staleTime`: `30s`, `gcTime`: `5m`, `refetchOnWindowFocus`: `false`.
- Retries transient `5xx`/network errors up to `2` times; skips retries for `400/401/403/404/409/422`.
- Mutations default to `retry: 0`.

## 4. Service Boundaries (`src/features/*/services/`)
`authService`, `employeeService`, `taskService`, `attendanceService`, `issueService`, `announcementService`, `notificationService`, `dashboardService`, `reportsService` — all anchored to `apiClient`.

## 5. Health Check Hook
- `src/services/healthService.ts` (`GET /health`) + `src/hooks/useBackendHealth.ts` (`["system", "health"]`).
- Live connectivity card available inside `/design-system`.

## 6. Auth Token Note
The backend issues a single JWT with expiry (no refresh token endpoint) and revokes tokens server-side via `revoked_tokens` on logout.
