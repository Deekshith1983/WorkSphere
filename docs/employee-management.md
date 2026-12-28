# Employee Management

## 1. Purpose & Overview

The Employee Management module allows the **Admin** (web console) to create, view, search, update, activate/deactivate, and reset devices for employee accounts, while allowing **Employees** (mobile app) to view and update only permitted personal profile fields. Employees cannot self-register.

### Related Files

| File | Responsibility |
|---|---|
| `backend/src/repositories/user.repository.ts` | Parameterized search/filter/sort/pagination (`findEmployeesPaginated`), `existsByEmployeeCode`, CRUD |
| `backend/src/validators/employee.validator.ts` | Zod schemas for creation, updates, status toggle, listing query params, self-profile |
| `backend/src/services/employee.service.ts` | Business rules, temp password generation, uniqueness checks, device reset + FCM cleanup |
| `backend/src/controllers/employee.controller.ts` | HTTP controllers using `asyncHandler` and `sendSuccess` |
| `backend/src/routes/employee.routes.ts` | Registers `/api/v1/employees/*` with `authenticate` and `authorizeRoles` |

---

## 2. Database Tables & Relationships

No schema changes were required.

- **`users`** (`id` PK, `employee_code` UNIQUE nullable, `name`, `email` UNIQUE, `phone`, `password_hash`, `role`, `designation`, `device_id`, `profile_photo_path`, `is_active`)
  - Only rows with `role = 'employee'` are returned or modified by Admin employee-management endpoints.
  - Because `tasks.assigned_to`, `attendance.user_id`, `issues.reported_by`, and `issues.assigned_to` reference `users.id` (immutable PK), updating an employee's name, email, phone, designation, or code preserves all historical relationships.
- **`device_tokens`** (`id` PK, `user_id` FK → `users.id`, `fcm_token` UNIQUE)
  - Cleared alongside `users.device_id` when Admin runs a device reset.

*(See [database.md](./database.md) for full table definitions and constraints.)*

---

## 3. Sensitive Data Protection

`toPublicEmployee()` in `employee.service.ts` strips **both** `password_hash` and the raw `device_id` from all employee API responses. Instead, it exposes `has_device_registered: boolean`.

---

## 4. Workflows

### Account Creation
1. Admin submits `employee_code`, `name`, `email`, optional `phone`, `designation`, and optional `password`.
2. Backend checks uniqueness of `email` (`409 EMAIL_ALREADY_EXISTS`) and `employee_code` (`409 EMPLOYEE_CODE_EXISTS`).
3. If `password` is omitted, a 12-character random temporary password is generated via `crypto.randomBytes`.
4. Password is hashed with `bcrypt` and stored in `users` with `role = 'employee'`, `is_active = 1`, `device_id = NULL`.
5. The `201` response returns the public employee object, the one-time `temporary_password`, and a `password_change_notice` advising the employee to change it via `POST /api/v1/auth/change-password`.

### Listing, Search, Filtering, Sorting & Pagination
`GET /api/v1/employees` supports:
- `search` — parameterized `LIKE` match across `name`, `employee_code`, and `email`
- `designation` — exact filter
- `is_active` — `true` or `false`
- `sort_by` — allowlisted: `id`, `name`, `employee_code`, `email`, `designation`, `is_active`
- `sort_order` — `asc` or `desc`
- `page` (default `1`), `limit` (default `20`, max `100`)

### Activation & Deactivation
- Uses `users.is_active` (never permanently deletes records).
- Setting `is_active = false` causes `authenticate` middleware and `/auth/login` to immediately reject the employee with `403 ACCOUNT_INACTIVE`.
- Reactivating (`is_active = true`) restores access while preserving the existing `device_id` binding.

### Device Reset
1. Admin calls `POST /api/v1/employees/:id/reset-device`.
2. Backend clears `users.device_id = NULL` and deletes all `device_tokens` for that user so the old device stops receiving push alerts.
3. On the employee's next login from their new phone, `POST /api/v1/auth/login` automatically binds the new `device_id`.

### Password Management
- Admin sets or auto-generates a temporary password at account creation (never returned again on subsequent GET/PUT calls).
- Employees change their password via `POST /api/v1/auth/change-password` (verifies current password, hashes new password with `bcrypt`, revokes current token `jti`).

---

## 5. API Endpoints (`/api/v1/employees`)

All routes require `authenticate`. Self-service `/me` routes are registered **before** `/:id`.

| Method & Path | Role | Purpose |
|---|---|---|
| `GET /api/v1/employees/me` | `employee` | Retrieve own profile |
| `PUT /api/v1/employees/me` | `employee` | Update permitted personal fields (`name`, `phone` only; strict Zod schema) |
| `POST /api/v1/employees` | `admin` | Create employee account with temporary password |
| `GET /api/v1/employees` | `admin` | List employees with search, filters, sorting, pagination |
| `GET /api/v1/employees/:id` | `admin` | Retrieve individual employee details |
| `PUT /api/v1/employees/:id` | `admin` | Update employee info (`employee_code`, `name`, `email`, `phone`, `designation`) |
| `PATCH /api/v1/employees/:id/status` | `admin` | Activate or deactivate employee (`{ is_active: boolean }`) |
| `POST /api/v1/employees/:id/reset-device` | `admin` | Clear `device_id` and stored FCM tokens |
| `POST /api/v1/employees/me/profile-photo` | `employee` | Add or replace own profile photo (`photo`, JPEG/PNG/WebP, max 5 MB); deletes old file |
| `DELETE /api/v1/employees/me/profile-photo` | `employee` | Delete own profile photo (`profile_photo_url` becomes `null`, UI falls back to `initials`) |
| `GET /api/v1/files/profile-photo/:userId` | `admin` or owner | Serve protected employee profile photo |

---

## 6. Validation Rules (Zod)

- `employee_code`: trimmed string, `1–30` chars, unique.
- `name`: trimmed string, `2–120` chars.
- `email`: valid email, max `150` chars, lowercased, unique.
- `phone`: exactly 10 digits (`/^\d{10}$/`), trimmed, nullable.
- `designation`: trimmed string, `1–100` chars, nullable.
- `password`: min `8` chars, max `128` chars (optional on creation; auto-generated if omitted).
- `PUT /employees/me`: `.strict()` schema allowing **only** `name` and `phone` (rejects `email`, `designation`, `role`, `is_active`, etc.).
- `:id`: coerced positive integer.

---

## 7. Connections to Other Features

- **Authentication (`auth`):** Uses `users` for login, `is_active` checks, `device_id` binding, and `/auth/change-password`.
- **Tasks, Attendance, Issues:** Foreign keys reference `users.id`, so employee updates and deactivation never break historical records.
- **Notifications:** Device reset clears `device_tokens` for the old phone.

---

## 8. Verification Results

All 11 end-to-end checks passed after `npm run build`:

| Test | Result |
|---|---|
| Create employee with auto-generated temp password | PASS (`201`, no `password_hash`/`device_id`) |
| Create employee with explicit temp password | PASS (`201`) |
| Duplicate `employee_code` & `email` prevented | PASS (`409`) |
| List with search, designation filter, sort, pagination | PASS (`200`, no sensitive fields) |
| Individual retrieval `GET /employees/:id` | PASS (`200`) |
| Update employee info & linked task/attendance/issue intact | PASS (`200`) |
| Employee self-profile `GET/PUT /employees/me` + strict field block | PASS (`200` / `400`) |
| Admin-only endpoints reject employee token | PASS (`403`) |
| Deactivate blocks access; reactivate restores access | PASS (`403` / `200`) |
| Device reset clears `device_id` & FCM token; new device binds | PASS (`200`) |
| Employee password change via `/auth/change-password` | PASS (`200`) |

All temporary test records were cleaned up after verification.

## Related Documents

- [Database Schema & Migrations](./database.md)
- [Authentication & Authorization](./authentication-authorization.md)
- [API Foundation](./api-foundation.md)
