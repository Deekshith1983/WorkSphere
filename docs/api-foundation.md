# API Foundation

## 1. Purpose & Architecture

The WorkSphere backend API is built with **Node.js, Express.js, and TypeScript**, structured around clearly separated responsibilities. Application initialization (`src/app.ts`) is decoupled from server startup (`src/server.ts`) so the Express app can be tested independently without binding a live port.

```text
backend/src/
├── config/
│   └── env.ts                   # Environment variables (PORT, NODE_ENV, CORS_ORIGINS, JSON_BODY_LIMIT, etc.)
├── utils/
│   ├── apiResponse.ts           # Standard sendSuccess() and sendError() helpers
│   ├── appError.ts              # Typed AppError factory (400, 401, 403, 404, 409, 415, 501)
│   └── asyncHandler.ts          # Async controller wrapper forwarding rejections to error middleware
├── middleware/
│   ├── securityHeaders.ts       # Baseline security HTTP headers
│   ├── requestLogger.ts         # Logs method, path, status, duration
│   ├── contentType.ts           # Rejects unsupported Content-Type on body-bearing requests
│   ├── validate.ts              # Zod validation middleware for body, params, query
│   └── errorHandler.ts          # notFoundHandler + centralized errorHandler
├── routes/
│   ├── index.ts                 # Registers all /api/v1/* module routers
│   ├── health.routes.ts         # GET /api/v1/health
│   └── placeholder.ts           # Placeholder router factory (501 NOT_IMPLEMENTED)
├── controllers/                 # Feature controllers (HTTP layer)
├── services/                    # Feature services (business logic)
├── repositories/                # Feature DB repositories (SQL queries & transactions)
├── db/                          # SQLite connection, migrations, statement cache, helpers, errors
├── app.ts                       # Express app initialization & middleware pipeline
└── server.ts                    # Startup, auto-migration, listen, graceful shutdown
```

---

## 2. Global Middleware Pipeline (`src/app.ts`)

Middleware runs in the following order:

1. `app.disable("x-powered-by")` — hides Express server signature.
2. `securityHeaders` — sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `X-XSS-Protection: 0`, and `Cross-Origin-Resource-Policy: same-site`.
3. `requestLogger` — logs `<METHOD> <URL> <STATUS> <DURATION>ms` (never logs request bodies or tokens).
4. `cors` — allows configured `CORS_ORIGINS` (comma-separated in `.env`), allows requests with no `Origin` header (React Native, curl), supports credentials, standard methods, and `Content-Type` / `Authorization` headers.
5. `checkContentType` — on `POST`, `PUT`, `PATCH` requests carrying a body (`Content-Length > 0` or `Transfer-Encoding`), allows only `application/json`, `application/x-www-form-urlencoded`, and `multipart/form-data` (returns `415 UNSUPPORTED_MEDIA_TYPE` otherwise). Empty-body requests pass through cleanly.
6. `express.json({ limit })` & `express.urlencoded({ extended: true, limit })` — bounded by `JSON_BODY_LIMIT` (default `1mb`).
7. `/api/v1` router (`src/routes/index.ts`).
8. `notFoundHandler` (`404 NOT_FOUND`).
9. `errorHandler` (centralized error handling).

---

## 3. API Versioning & Registered Routes

All routes are mounted under **`/api/v1`**.

| Prefix | Status | Notes |
|---|---|---|
| `/api/v1/health` | Implemented | Server + SQLite connectivity check |
| `/api/v1/auth` | Placeholder (`501`) | Auth routes (login, refresh, logout, profile, password, forgot/reset) |
| `/api/v1/employees` | Placeholder (`501`) | Employee management & device reset |
| `/api/v1/tasks` | Placeholder (`501`) | Task lifecycle, updates, attachments, reassignment |
| `/api/v1/attendance` | Placeholder (`501`) | Daily check-in/out, today, history |
| `/api/v1/issues` | Placeholder (`501`) | Issue reporting, assignment, task conversion, closing |
| `/api/v1/notifications` | Placeholder (`501`) | Notifications, device tokens, announcements |
| `/api/v1/settings` | Placeholder (`501`) | Office geofence and start time settings |
| `/api/v1/reports` | Placeholder (`501`) | Dashboard and date-filtered reports |
| `/api/v1/files` | Placeholder (`501`) | Permission-checked uploaded file serving |

---

## 4. Health-Check Endpoint

**`GET /api/v1/health`**

Checks server availability and executes `SELECT 1` against the shared SQLite connection without exposing file paths or internal details.

- **Healthy (`200 OK`):**
```json
{
  "success": true,
  "message": "Backend and database are healthy.",
  "data": {
    "status": "ok",
    "service": "worksphere-backend",
    "database": "connected"
  }
}
```
- **Database unavailable (`503 Service Unavailable`):**
```json
{
  "success": false,
  "error": {
    "code": "DATABASE_UNAVAILABLE",
    "message": "Backend is running, but the database is unavailable.",
    "statusCode": 503
  }
}
```

---

## 5. Standard API Response Structure

### Success (`sendSuccess(res, data, message, statusCode)`)
```json
{
  "success": true,
  "message": "Backend and database are healthy.",
  "data": {}
}
```

### Error (`sendError(res, statusCode, code, message, details?)`)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "statusCode": 400,
    "details": [
      { "field": "email", "message": "Invalid email" }
    ]
  }
}
```

---

## 6. Centralized Error Handling (`src/middleware/errorHandler.ts`)

| Error Source | HTTP Status | Error Code | Details Included |
|---|---:|---|---|
| `ZodError` | `400` | `VALIDATION_ERROR` | `[{ field, message }]` |
| `AppError` | custom | custom | optional `details` |
| `DatabaseError` | `400`/`404`/`409`/`503`/`500` | mapped DB code | No raw SQL |
| Malformed JSON (`SyntaxError` / `entity.parse.failed`) | `400` | `INVALID_JSON` | None |
| Payload too large (`entity.too.large`) | `413` | `PAYLOAD_TOO_LARGE` | None |
| Unhandled errors | `500` | `INTERNAL_ERROR` | None (stack traces never sent to client; suppressed in production logs) |

---

## 7. Zod Request Validation Integration (`src/middleware/validate.ts`)

Use `validateRequest({ body, params, query })` before a controller to parse and coerce incoming inputs. Validation failures are automatically forwarded to `errorHandler` and returned as `400 VALIDATION_ERROR`.

```ts
import { Router } from "express";
import { z } from "zod";
import { validateRequest } from "../middleware/validate";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

const createExampleSchema = z.object({
  title: z.string().min(1),
});

router.post(
  "/",
  validateRequest({ body: createExampleSchema }),
  asyncHandler(async (req, res) => {
    // req.body is already validated
  })
);
```

---

## 8. Registering Future Feature Modules

1. Create `src/routes/<feature>.routes.ts` exporting an Express `Router`.
2. Create `src/controllers/<feature>.controller.ts` using `sendSuccess()` and `asyncHandler()`.
3. Create `src/services/<feature>.service.ts` calling repositories in `src/repositories/`.
4. Replace the matching `createPlaceholderRouter(...)` call in `src/routes/index.ts`.
5. Add/update documentation in `WorkSphere/docs/<feature>.md`.

---

## 9. Verification Results

Verified after `npm run build` using live HTTP requests against the compiled Express app (`dist/app.js`):

| Check | Result |
|---|---|
| `GET /api/v1/health` | `200`, `success: true`, `database: "connected"` |
| Security headers (`X-Content-Type-Options`, `X-Frame-Options`, no `X-Powered-By`) | PASS |
| Placeholder routes (`/auth`, `/employees`, `/tasks`, `/attendance`, `/issues`) | `501 NOT_IMPLEMENTED` |
| Unknown route (`/api/v1/does-not-exist`) | `404 NOT_FOUND` |
| Unsupported `Content-Type` (`text/plain` with body) | `415 UNSUPPORTED_MEDIA_TYPE` |
| Malformed JSON body | `400 INVALID_JSON` |
| Empty-body `POST /api/v1/tasks` | Passes content-type check → `501` |
| `validateRequest` + `errorHandler` on invalid Zod input | `400 VALIDATION_ERROR` with `details` |

## Related Documents

- [Database Schema & Migrations](./database.md)
- [Database Verification Report](./database-verification.md)
- [Database Query Layer](./database-query-layer.md)
