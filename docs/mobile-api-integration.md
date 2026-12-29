# Mobile API Integration

This document covers the centralized HTTP communication layer between the **WorkSphere Employee Mobile App** (`mobile/`, React Native + Expo + TypeScript) and the **WorkSphere Backend** (`backend/`, Node.js + Express + TypeScript + SQLite `better-sqlite3`).

## 1. Purpose and Architecture

All network requests flow through a single centralized Axios instance (`mobile/src/services/apiClient.ts`) rather than creating separate HTTP clients per feature or placing Axios calls inside UI screens.

```
UI Screens / Feature Hooks
        │
        ▼
Feature Services (authService, taskService, attendanceService, ...)
        │
        ▼
apiClient (Axios instance + request/response interceptors)
   ├── tokenStorage (expo-secure-store: JWT + device ID)
   ├── apiError (normalized ApiError class)
   └── uploadMultipart (multipart/form-data helper)
        │
        ▼
WorkSphere Backend REST API (/api/v1)
```

### Related Files

| File | Responsibility |
|---|---|
| `mobile/.env.example` | Sample environment configuration for dev/prod |
| `mobile/src/config/env.ts` | Exposes `ENV.API_BASE_URL` and `ENV.API_TIMEOUT_MS` |
| `mobile/src/types/index.ts` | Shared `ApiSuccessResponse<T>`, `ApiErrorResponse`, `PaginationMeta` |
| `mobile/src/services/tokenStorage.ts` | Secure storage for JWT access token and device ID |
| `mobile/src/services/apiError.ts` | `ApiError` class, `isApiError` guard, `ValidationDetail` type |
| `mobile/src/services/apiClient.ts` | Single Axios instance, interceptors, `setUnauthorizedHandler` |
| `mobile/src/services/uploadService.ts` | Reusable `uploadMultipart<T>` helper with progress callback |
| `mobile/src/services/healthService.ts` | `GET /health` connectivity check |
| `mobile/src/services/index.ts` | Barrel export for all services and helpers |

## 2. Environment Configuration

Copy `mobile/.env.example` to `mobile/.env` and set the values for your environment:

```env
# Replace with your Linux machine's local network IP when testing on a physical phone.
# Do NOT use localhost or 127.0.0.1 on a physical Android/iOS device.
EXPO_PUBLIC_API_BASE_URL=http://172.19.101.81:3000/api/v1
EXPO_PUBLIC_API_TIMEOUT_MS=15000
```

- **Development (physical Android/iOS device):** Use your Linux machine's LAN IP (e.g., `http://172.19.101.81:3000/api/v1`). `localhost` and `127.0.0.1` refer to the phone itself and cannot reach the backend. Ensure both devices share the same network and the backend port is open.
- **Production:** Set `EXPO_PUBLIC_API_BASE_URL` to the deployed HTTPS backend URL (e.g., `https://api.yourdomain.com/api/v1`).
- `mobile/src/config/env.ts` reads both variables with sensible defaults (`15_000` ms timeout).

## 3. Secure Token and Device Storage

`tokenStorage` (`mobile/src/services/tokenStorage.ts`) wraps `expo-secure-store` so JWT tokens are never placed in `AsyncStorage` or ordinary Zustand state:

- `worksphere_access_token` — `getAccessToken()`, `setAccessToken(token)`, `removeAccessToken()`
- `worksphere_device_id` — `getDeviceId()`, `setDeviceId(deviceId)`

## 4. Request and Response Interceptors

### Request Interceptor (`apiClient.ts`)
- Sets `Content-Type: application/json` for non-`FormData` requests (preserving the multipart boundary when uploading `FormData`).
- Reads the JWT from `tokenStorage.getAccessToken()` and attaches `Authorization: Bearer <token>` when present.
- Default `Accept: application/json` header is configured on the Axios instance.

### Response Interceptor (`apiClient.ts`)
Passes successful responses (`200`, `201`) straight through and normalizes all failures into `ApiError`:

| Condition / HTTP Status | Error Code | Behavior |
|---|---|---|
| Timeout (`ECONNABORTED`) | `REQUEST_TIMEOUT` | `statusCode: 0`, `isTimeout: true` |
| No response (offline / unreachable) | `NETWORK_ERROR` | `statusCode: 0`, `isNetworkError: true` |
| `400` | Backend code or `HTTP_400` | Invalid request |
| `401` | Backend code or `HTTP_401` | Calls global `onUnauthorized(apiError)` if registered |
| `403` | Backend code or `HTTP_403` | Permission denied |
| `404` | Backend code or `HTTP_404` | Resource not found |
| `409` | Backend code or `HTTP_409` | Conflict / duplicate operation |
| `422` | Backend code or `HTTP_422` | Validation error (with optional `details`) |
| `429` | Backend code or `HTTP_429` | Rate limit / too many attempts |
| `500` / `502` / `503` | Backend code or `HTTP_<status>` | Server unavailable |

Use `setUnauthorizedHandler(handler)` once in the authentication/session layer so expired, revoked, or invalid tokens trigger a single centralized logout flow rather than duplicating logout logic in screens or services.

## 5. Standard Backend Response Format

Shared types in `mobile/src/types/index.ts` mirror the backend (`backend/src/utils/apiResponse.ts`) exactly:

```ts
// Success
{
  success: true,
  message: string,
  data: T
}

// Error
{
  success: false,
  error: {
    code: string,
    message: string,
    statusCode: number,
    details?: Array<{ field: string; message: string }>
  }
}

// Pagination metadata
{
  page: number,
  limit: number,
  total: number,
  total_pages: number
}
```

## 6. Multipart File Uploads

`uploadMultipart<T>` (`mobile/src/services/uploadService.ts`) handles `multipart/form-data` uploads with optional extra form fields and upload progress reporting (`onProgress(percent)`).

Supported upload use cases:
- Task proof photo attachments (`POST /tasks/:id/attachments`)
- Issue photo attachments (`POST /issues/:id/attachments`)
- Employee profile photo (`POST /employees/me/profile-photo`)

> **Note:** Attendance check-in and check-out are **JSON-only** (`{ location_enabled, latitude, longitude, device_id }`). Attendance selfies are not used or stored.

## 7. Feature Service Modules

Each domain has a dedicated service module under `mobile/src/services/`:

| Service | Status | Planned / Connected Backend Endpoints |
|---|---|---|
| `healthService` | Implemented | `GET /health` |
| `authService` | Placeholder | `/auth/login`, `/auth/logout`, `/auth/me`, `/auth/change-password` |
| `employeeService` | Placeholder | `/employees/me`, `/employees/me/profile-photo` |
| `taskService` | Placeholder | `/tasks/my-tasks`, `/tasks/:id`, `/accept`, `/rejection-request`, `/start`, `/updates`, `/attachments`, `/submit` |
| `attendanceService` | Placeholder | `/attendance/today`, `/attendance/check-in`, `/attendance/check-out`, `/attendance/my-attendance` |
| `issueService` | Placeholder | `/issues`, `/issues/my-issues`, `/issues/assigned`, `/issues/:id`, `/start`, `/complete`, `/attachments` |
| `notificationService` | Placeholder | `/notifications/device-token`, `/notifications`, `/notifications/unread`, `/read`, `/read-all` |
| `announcementService` | Placeholder | `/announcements/my-announcements`, `/announcements/:id` |

## 8. Database and Feature Connections

The mobile API layer does not access SQLite directly; all persistence goes through the backend `/api/v1` endpoints, which read/write the existing 12 tables (`users`, `tasks`, `task_updates`, `task_attachments`, `attendance`, `issues`, `issue_attachments`, `notifications`, `announcements`, `device_tokens`, `revoked_tokens`, `office_settings`). See `docs/database.md` and `docs/api-foundation.md` for full table schemas and backend contracts.

## 9. Verification Results

Verified after completing the API integration layer:

1. **TypeScript compilation (`cd mobile && npx tsc --noEmit`):** Passed with exit code `0` (0 errors).
2. **Backend response envelope check** against compiled `backend/dist/app.js` on an ephemeral `127.0.0.1` port:
   - `GET /api/v1/health` → `200`, `{ success: true, message: "Backend and database are healthy.", data: { status: "ok", service: "worksphere-backend", database: "connected" } }`
   - `GET /api/v1/does-not-exist` → `404`, `{ success: false, error: { code: "NOT_FOUND", statusCode: 404, ... } }`
   - `GET /api/v1/employees/me` (no token) → `401`, `{ success: false, error: { code: "TOKEN_MISSING", statusCode: 401, ... } }`
3. **Axios interceptor checks** (using `mobile/node_modules/axios` with `proxy: false` in Node):
   - Health `200` → `database: "connected"`
   - `404` → `statusCode: 404`, `code: "NOT_FOUND"`
   - `401` → `statusCode: 401`, `code: "TOKEN_MISSING"`, `onUnauthorized` callback triggered
   - Unreachable port (`http://127.0.0.1:1/api/v1`) → `NETWORK_ERROR`, `isNetworkError: true`
   - Timeout (`50 ms` against a `300 ms` endpoint) → `REQUEST_TIMEOUT`, `isTimeout: true`

> **Note:** On-device LAN testing from the physical phone requires the backend server running and reachable at `http://172.19.101.81:3000/api/v1`.
