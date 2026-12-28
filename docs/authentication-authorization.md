# Authentication & Authorization

## 1. Purpose & Architecture

WorkSphere enforces authenticated, role-based access for all protected API endpoints using **JWT (`jsonwebtoken`)**, **bcrypt**, **Zod**, **Express.js**, **TypeScript**, and **SQLite (`better-sqlite3`)**. There is **no public registration**; Admin creates employee accounts, and the initial Admin account is created via a backend CLI script.

### Related Files

| File | Responsibility |
|---|---|
| `backend/src/config/env.ts` | Reads `JWT_SECRET`, `JWT_EXPIRES_IN`, and `BCRYPT_SALT_ROUNDS` |
| `backend/src/utils/auth.ts` | Password hashing/verification (`bcrypt`), JWT sign/verify, `sanitizeUser()` |
| `backend/src/types/express.d.ts` | Extends `Express.Request` with `user?: SafeUser` and `tokenJti?: string` |
| `backend/src/middleware/auth.ts` | `authenticate` and `authorizeRoles(...roles)` middleware |
| `backend/src/middleware/rateLimit.ts` | Sliding-window in-memory rate limiter for login attempts |
| `backend/src/validators/auth.validator.ts` | Zod schemas (`loginSchema`, `changePasswordSchema`) |
| `backend/src/services/auth.service.ts` | Login, device binding, logout revocation, profile lookup, password change |
| `backend/src/controllers/auth.controller.ts` | HTTP controllers using `asyncHandler` and `sendSuccess` |
| `backend/src/routes/auth.routes.ts` | Registers `/api/v1/auth/*` endpoints |
| `backend/src/scripts/createAdmin.ts` | CLI script to create the initial Admin account safely |

---

## 2. Database Tables Used

No schema changes were needed. Authentication uses two existing tables:

- **`users`** (`id`, `employee_code`, `name`, `email`, `phone`, `password_hash`, `role`, `designation`, `device_id`, `is_active`)
  - Credentials checked against `email` and `password_hash`
  - Account status checked via `is_active`
  - Role enforced via `role` (`'admin'` or `'employee'`)
  - Employee phone binding stored in `device_id`
- **`revoked_tokens`** (`id`, `jti`, `revoked_at`)
  - Stores unique JWT IDs (`jti`) revoked on logout or password change

*(See [database.md](./database.md) for full column specs and constraints.)*

---

## 3. Initial Admin Account Creation (CLI)

The initial Admin account cannot be created through any public API. Use the CLI script from `WorkSphere/backend/`:

```bash
npm run create-admin -- --name "Admin Name" --email "admin@worksphere.io" --password "StrongPassword123"
```

Environment variables (`ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, optional `ADMIN_PHONE`) are also accepted.

**Safeguards:**
- Validates inputs with Zod (name >= 2 chars, valid email, password >= 8 chars).
- Runs pending SQL migrations automatically before checking accounts.
- Blocks creation if an `admin` account already exists or the email is already in use.
- Hashes password with `bcrypt` (`BCRYPT_SALT_ROUNDS`, default `10`) and sets `employee_code = NULL`, `device_id = NULL`, `role = 'admin'`.

---

## 4. Password Hashing & JWT Lifecycle

- **Password hashing:** `bcrypt.hash()` with `BCRYPT_SALT_ROUNDS` (default `10`). Plain-text passwords are never stored, and `sanitizeUser()` strips `password_hash` from every API response.
- **JWT payload:** `{ sub: user.id, role: user.role, jti: crypto.randomUUID(), iat, exp }`.
- **Expiration:** Configured via `JWT_EXPIRES_IN` (default `'1d'`).
- **Signing secret:** Configured via `JWT_SECRET` in `.env`.
- **Revocation:** Calling `POST /api/v1/auth/logout` or `POST /api/v1/auth/change-password` inserts the token's `jti` into `revoked_tokens`. Every protected request checks `revoked_tokens` and rejects revoked tokens with `401 TOKEN_REVOKED`.

---

## 5. Authentication vs Authorization Middleware (`src/middleware/auth.ts`)

- **`authenticate` (Who you are):**
  1. Extracts `Authorization: Bearer <token>`.
  2. Verifies JWT signature and expiration (`TOKEN_MISSING`, `TOKEN_INVALID`, `TOKEN_EXPIRED`).
  3. Checks `revoked_tokens` for `jti` (`TOKEN_REVOKED`).
  4. Fetches user from `users` table (`USER_NOT_FOUND`).
  5. Rejects inactive users (`403 ACCOUNT_INACTIVE`).
  6. Attaches `req.user` (`SafeUser`) and `req.tokenJti`.
- **`authorizeRoles(...roles)` (What you can do):**
  - Verifies `req.user.role` is in the allowed list (`'admin'` or `'employee'`).
  - Returns `403 FORBIDDEN` if the role is not permitted.

---

## 6. Employee Device Binding

Each employee account is bound to a single device using `users.device_id`:

1. Employee submits `email`, `password`, and `device_id` to `POST /api/v1/auth/login`.
2. Missing `device_id` for an employee returns `400 DEVICE_ID_REQUIRED`.
3. If `users.device_id` is `NULL` (first login or after an Admin device reset), the submitted `device_id` is saved and login succeeds.
4. If `users.device_id` matches the submitted `device_id`, login succeeds.
5. If it does not match, login is denied with `403 DEVICE_MISMATCH`.
6. Admin device reset (implemented in the Employee Management module) clears `users.device_id` so the employee can bind their new phone on next login.

*(Admin logins from the web console do not require `device_id`.)*

---

## 7. API Endpoints

| Method & Path | Access | Body / Validation | Response |
|---|---|---|---|
| `POST /api/v1/auth/login` | Public (rate-limited: 10 req / 15 min / IP) | `{ email, password, device_id? }` | `200` with `{ access_token, token_type: "Bearer", expires_in, user }` |
| `POST /api/v1/auth/logout` | Authenticated | None | `200`, revokes current token `jti` |
| `GET /api/v1/auth/me` | Authenticated | None | `200` with safe user profile |
| `POST /api/v1/auth/change-password` | Authenticated | `{ current_password, new_password }` (min 8 chars, must differ) | `200`, updates bcrypt hash & revokes current token |

---

## 8. Security Rules

- Generic `401 INVALID_CREDENTIALS` on unknown email or wrong password (prevents email enumeration).
- Rate limiting on `POST /api/v1/auth/login` (`429 TOO_MANY_REQUESTS` after 10 attempts in 15 minutes per IP).
- `password_hash` is never returned in any response or stored on `req.user`.
- Strict Zod validation on login email, password length, device ID, and password change.
- Protected endpoints fail closed if the token is missing, malformed, expired, revoked, or belongs to a deleted/inactive user.

---

## 9. Connections to Other Features

- **Employees module:** Will use `authenticate` + `authorizeRoles('admin')`, create employee accounts with bcrypt-hashed temporary passwords, deactivate accounts (immediately blocked by `authenticate`), and reset `users.device_id`.
- **Tasks, Attendance, Issues, Notifications, Settings, Reports, Files:** All will attach `authenticate` and appropriate `authorizeRoles(...)` middleware.

---

## 10. Verification Results

All 11 end-to-end checks passed after `npm run build`:

| Test | Result |
|---|---|
| Admin login with valid credentials (no `password_hash` exposed) | PASS (`200`) |
| Employee first-device registration (`phone-A` bound) | PASS (`200`) |
| Employee login from registered device | PASS (`200`) |
| Second unregistered device (`phone-B`) rejected | PASS (`403 DEVICE_MISMATCH`) |
| Invalid password rejected | PASS (`401 INVALID_CREDENTIALS`) |
| Inactive account rejected | PASS (`403 ACCOUNT_INACTIVE`) |
| `GET /api/v1/auth/me` with valid token | PASS (`200`) |
| Expired JWT rejected | PASS (`401 TOKEN_EXPIRED`) |
| Role-based protection (`authorizeRoles('admin')`) | PASS (`200` admin / `403` employee) |
| Logout revokes token in `revoked_tokens` | PASS (`401 TOKEN_REVOKED`) |
| Change password updates hash, revokes old token, allows login with new password | PASS (`200` / `401` / `200`) |

All temporary test records were cleaned up after verification.

## Related Documents

- [Database Schema & Migrations](./database.md)
- [Database Query Layer](./database-query-layer.md)
- [API Foundation](./api-foundation.md)
