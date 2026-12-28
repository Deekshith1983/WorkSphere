# Attendance Management

## 1. Attendance Rules

Enforced strictly on the backend (no schema changes):
- One check-in and one check-out per employee per day (`UNIQUE (user_id, date)`).
- Required every day from the active task's `start_date` until the work is submitted (**Sundays included**).
- Must be inside the permitted GPS geofence radius (calculated server-side via Haversine).
- Live selfie image required for both check-in and check-out (no gallery option in mobile UI; no fingerprint check).
- Actual timestamps are recorded by the backend server.
- Registered device (`users.device_id`) is verified on both check-in and check-out.

### Related Files

| File | Responsibility |
|---|---|
| `backend/src/utils/geo.ts` | Server-side Haversine distance calculation & office-timezone date/time helpers |
| `backend/src/middleware/upload.ts` | `attendanceSelfieUpload` (Multer disk storage under `<UPLOAD_DIR>/attendance/`, JPEG/PNG/WebP, max 5 MB) |
| `backend/src/middleware/validate.ts` | Cleans up uploaded Multer file if Zod validation fails |
| `backend/src/repositories/attendance.repository.ts` | Filtered listing, `findActiveTasksForDate`, CRUD |
| `backend/src/validators/attendance.validator.ts` | Zod schemas for check-in/out coords, `device_id`, query filters |
| `backend/src/services/attendance.service.ts` | Eligibility, geofence Scenarios A & B, late calc, working hours, statuses, notifications |
| `backend/src/controllers/attendance.controller.ts` | HTTP controllers using `asyncHandler` and `sendSuccess` |
| `backend/src/routes/attendance.routes.ts` | Registers `/api/v1/attendance/*` |
| `backend/src/routes/file.routes.ts` | Protected selfie endpoints `/api/v1/files/attendance-checkin/:id` & `attendance-checkout/:id` |

---

## 2. Attendance Eligibility

`attendanceRepository.findActiveTasksForDate(userId, dateStr)` queries tasks where:
- `assigned_to = userId`
- `status IN ('assigned', 'accepted', 'in_progress')`
- `date(start_date) <= date(dateStr)`

Sundays are not excluded. If an employee has **multiple** active tasks, submitting one task does **not** end attendance requirements while any other active task remains.

---

## 3. Location Validation (Server-Side Haversine)

Computed exclusively on the server using `calculateDistanceMeters()` in `src/utils/geo.ts`:
- **Scenario A (Active task with location):** Allowed if the employee is within the radius of **any** active task's `(latitude, longitude, radius_m)`. If a task omits `radius_m`, falls back to `office_settings.radius_m` (or `100 m`).
- **Outside radius:** Rejected with `403 OUTSIDE_GEOFENCE`, returning `distance_m`, `allowed_radius_m`, and `site_label`.

---

## 4. Office-Location Fallback (Scenario B)

If the employee has no active task with GPS coordinates, the backend falls back to `office_settings` (`latitude`, `longitude`, `radius_m`). If `office_settings` is not configured, returns `400 LOCATION_NOT_CONFIGURED`.

---

## 5. Live Selfie Capture Requirements

- Uploaded as `multipart/form-data` under field name `selfie`.
- Validates MIME type (`image/jpeg`, `image/png`, `image/webp`) and max file size (`5 MB`).
- Saved locally under `<UPLOAD_DIR>/attendance/<uuid><ext>` with relative paths stored in `check_in_selfie_path` and `check_out_selfie_path`.
- Orphaned files are removed immediately if validation, device, geofence, or duplicate checks fail.
- Served securely via `GET /api/v1/files/attendance-checkin/:attendanceId` and `GET /api/v1/files/attendance-checkout/:attendanceId` (owner or `admin` only, with path-traversal protection and `X-Content-Type-Options: nosniff`).

> **Note:** In-app camera capture enforces workflow discipline on mobile, but is not biometric or liveness detection.

---

## 6. Check-In Workflow (`POST /api/v1/attendance/check-in`)

1. Authenticate employee and accept `selfie`, `location_enabled`, `latitude`, `longitude`, `device_id`.
2. Require `location_enabled = true` (`400 VALIDATION_ERROR` if missing, `400 LOCATION_DISABLED` if `false`) and valid non-empty coordinates.
3. Reject missing selfie (`400 SELFIE_REQUIRED`) or invalid image (`400 INVALID_FILE_TYPE`).
3. Verify `device_id` matches `users.device_id` (`403 DEVICE_MISMATCH`).
4. Compute local date/time in `OFFICE_TIMEZONE` (default `Asia/Kolkata`).
5. Reject duplicate check-in for the same employee & date (`409 ALREADY_CHECKED_IN`).
6. Validate location against allowed sites (Scenario A or B).
7. Calculate `is_late` against `office_settings.start_time`.
8. Persist row in `attendance` and dispatch notifications.

---

## 7. Check-Out Workflow (`POST /api/v1/attendance/check-out`)

1. Authenticate employee and validate `selfie`, `location_enabled`, `latitude`, `longitude`, `device_id`.
2. Require `location_enabled = true` (`400 VALIDATION_ERROR` if missing, `400 LOCATION_DISABLED` if `false`).
3. Verify registered device (`403 DEVICE_MISMATCH`).
3. Verify employee checked in today (`409 NOT_CHECKED_IN`) and has not already checked out (`409 ALREADY_CHECKED_OUT`).
4. Validate location within allowed radius.
5. Save `check_out_time`, coordinates, and `check_out_selfie_path`.
6. Compute `working_hours` and dispatch notification.

---

## 8. Late Attendance Calculation

Uses `env.OFFICE_TIMEZONE` (default `Asia/Kolkata`) via `Intl.DateTimeFormat`:
- Converts local check-in `HH:mm:ss` and `office_settings.start_time` to seconds since midnight.
- `is_late = checkInSeconds > startTimeSeconds`.
- Stored in `attendance.is_late`.

---

## 9. Daily Attendance Statuses

| Status | Rule |
|---|---|
| `Present` | Both `check_in_time` and `check_out_time` recorded |
| `Incomplete` | `check_in_time` recorded, `check_out_time` is `NULL` |
| `Absent` | No check-in, `date <= today`, and active task eligibility applies (Sundays included) |
| `Upcoming` | `date > today`, or no active task requires attendance yet |

Future dates are never marked `Absent`.

---

## 10. Working-Hours Calculation

Computed dynamically from `(check_out_time - check_in_time) / 3,600,000`, rounded to 2 decimal places (`null` until check-out is completed).

---

## 11. Admin Attendance Management

- `GET /api/v1/attendance` supports filtering by `user_id`, `date`, `from_date`, `to_date`, `is_late`, `status` (`Present`, `Incomplete`, `Absent`, `Upcoming`), `page`, and `limit`.
- When filtering by `Absent` or `Upcoming` for a date, rows are synthesized across active employees without check-in records.
- Includes check-in/out timestamps, GPS coordinates, late status, working hours, and protected selfie URLs.

---

## 12. API Endpoints (`/api/v1/attendance` & `/api/v1/files`)

| Method & Path | Role | Purpose |
|---|---|---|
| `POST /api/v1/attendance/check-in` | `employee` | Check in with live selfie, GPS, and `device_id` |
| `POST /api/v1/attendance/check-out` | `employee` | Check out with live selfie, GPS, and `device_id` |
| `GET /api/v1/attendance/today` | `employee` | Today's attendance status, record, eligibility, and `allowed_sites` |
| `GET /api/v1/attendance/my-attendance` | `employee` | Own paginated attendance history |
| `GET /api/v1/attendance` | `admin` | List/filter all attendance records |
| `GET /api/v1/attendance/employee/:id` | `admin` | Employee-specific attendance history |
| `GET /api/v1/attendance/:id` | `admin` or owner | Single attendance record details |
| `GET /api/v1/files/attendance-checkin/:id` | `admin` or owner | Protected check-in selfie |
| `GET /api/v1/files/attendance-checkout/:id` | `admin` or owner | Protected check-out selfie |

Static routes (`/my-attendance`, `/today`, `/employee/:id`) are registered before `/:id`. Employee endpoints always use `req.user.id`.

---

## 13. Database Relationships

Uses existing tables with no schema changes:
- **`attendance`**: `user_id` FK → `users.id`, `UNIQUE (user_id, date)`.
- **`tasks`**: queried for active task eligibility and Scenario A geofence sites.
- **`office_settings`**: queried for Scenario B fallback location/radius and `start_time` late threshold.
- **`users`**: checked for `device_id` binding.

---

## 14. Notification Integration

Uses `notificationService.dispatchSafely()` after SQLite writes commit:
- Check-in → `attendance_checked_in` (or `attendance_late`) to employee.
- Late check-in → `attendance_late` to Admin(s).
- Check-out → `attendance_checked_out` to employee (with working hours).

*(Scheduled missing-attendance reminders will run via `node-cron` calling `notificationService`.)*

---

## 15. Testing Results

Tested end-to-end against the live Express app and SQLite DB using the real Admin account (left untouched; all temporary records, office settings, files, notifications, and test tokens cleaned up):

| Test Scenario | Result |
|---|---|
| Check-out without check-in rejected | PASS (`409 NOT_CHECKED_IN`) |
| Missing selfie rejected | PASS (`400 SELFIE_REQUIRED`) |
| Invalid image MIME type (`application/pdf`) rejected | PASS (`400 INVALID_FILE_TYPE`) |
| Device mismatch rejected | PASS (`403 DEVICE_MISMATCH`) |
| Outside office geofence rejected | PASS (`403 OUTSIDE_GEOFENCE`) |
| Scenario B office-fallback check-in → `Incomplete`, `is_late: true` | PASS (`201`) |
| Duplicate check-in prevented | PASS (`409 ALREADY_CHECKED_IN`) |
| Check-out → `Present` + `working_hours` calculated | PASS (`200`) |
| Duplicate check-out prevented | PASS (`409 ALREADY_CHECKED_OUT`) |
| Protected selfie serving (owner & admin `200`, non-owner `403`) | PASS |
| Scenario A task-site check-in + `Absent` & `Upcoming` status synthesis | PASS |
| Admin-only & ownership RBAC checks | PASS (`403` / `200`) |

## Related Documents

- [Database Schema & Migrations](./database.md)
- [Task Management](./task-management.md)
- [Notification Management](./notification-management.md)
- [Employee Management](./employee-management.md)
- [Authentication & Authorization](./authentication-authorization.md)
