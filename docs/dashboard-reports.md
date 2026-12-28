# Dashboard & Reports

## 1. Module Purpose

The Dashboard and Reports module provides the **Admin** (web console) with real-time operational statistics and date-filtered reports across employees, tasks, attendance, and issues. All metrics are computed dynamically from the existing **12 SQLite tables** using cached `better-sqlite3` prepared statements—no extra dashboard tables or duplicated data were added.

### Related Files

| File | Responsibility |
|---|---|
| `backend/src/repositories/report.repository.ts` | Parameterized SQL aggregation queries for overview, tasks, issues, attendance, and employee performance |
| `backend/src/validators/report.validator.ts` | Zod schemas for `period`, `from_date`, `to_date`, and module-specific filters |
| `backend/src/services/report.service.ts` | Consistent timezone date-range resolution (`resolveDateRange`) and rate calculations |
| `backend/src/controllers/report.controller.ts` | HTTP controllers using `asyncHandler` and `sendSuccess` |
| `backend/src/routes/dashboard.routes.ts` | Registers `/api/v1/dashboard/*` (Admin only) |
| `backend/src/routes/report.routes.ts` | Registers `/api/v1/reports/*` (Admin only) |

---

## 2. Dashboard Statistics & Calculation Rules

- **Employees:** `total`, `active` (`is_active = 1`), `inactive` (`is_active = 0`) scoped to `role = 'employee'`.
- **Tasks:** counts by status (`assigned`, `accepted`, `rejected`, `in_progress`, `submitted`, `approved`), `pending` (`assigned + accepted`), `awaiting_review` (`submitted`), `overdue` (`status NOT IN ('submitted', 'approved') AND datetime(due_at) < datetime('now')`), and priority breakdown (`High`, `Medium`, `Low`).
- **Issues:** counts by status (`reported`, `assigned`, `in_progress`, `completed`, `resolved`, `closed`), `pending` (`reported + assigned`), and `overdue` (`due_at` past and not completed/resolved/closed).
- **Attendance Today:**
  - `present`: both `check_in_time` and `check_out_time` recorded.
  - `incomplete` / `currently_working`: `check_in_time` recorded, `check_out_time` is `NULL`.
  - `not_checked_in`: active employees without a check-in today.
  - `absent`: not checked in today **and** has an active task with `start_date <= today` (Sundays included).
  - `upcoming`: active employees not checked in and without an active task requiring attendance today.
  - `late`: `is_late = 1` today.
  - `total_working_hours`: summed via `(julianday(check_out_time) - julianday(check_in_time)) * 24.0`, rounded to 2 decimals.

---

## 3. Employee Performance Calculation Rules

Calculated for the resolved date range (`from_date` to `to_date`) using independent per-table prepared queries (preventing join-multiplication duplicate counts):
- `total_tasks`, `pending_tasks`, `in_progress_tasks`, `submitted_tasks`, `approved_tasks`, `overdue_tasks`.
- **`rejection_requests`** (`task_updates.status = 'rejection_requested'`) reported separately from **`approved_rejections`** (`task_updates.status = 'rejection_approved'`). Pending/denied requests are never counted as approved rejections.
- `attendance_days`, `present_days`, `incomplete_days`, `late_days`, `total_working_hours`.
- `assigned_issues`, `completed_issues`.

---

## 4. Task, Attendance & Issue Report Logic

- **Task Report (`GET /api/v1/reports/tasks`):** filters by date range (`start_date`), `assigned_to`, `priority`, and `status`. Computes `approval_rate_percent` (approved only—`submitted` is never counted as approved) and `submission_rate_percent`, plus per-employee comparison (`by_employee`).
- **Attendance Report (`GET /api/v1/reports/attendance`):** filters by date range and `user_id`. Returns overall `summary`, `daily` breakdown, `by_employee` totals, and `today_status_breakdown` (`present`, `incomplete`, `absent`, `upcoming`).
- **Issue Report (`GET /api/v1/reports/issues`):** aggregates strictly from the `issues` table (so issues converted into tasks are **never double-counted**), with filters for `assigned_to`, `status`, and date range, plus `completion_rate_percent`.

---

## 5. Date Filtering & Timezone Rules

`resolveDateRange()` uses `env.OFFICE_TIMEZONE` (default `Asia/Kolkata`):

| Query | Resolved Range |
|---|---|
| `period=today` | `today → today` |
| `period=week` | `today - 6 days → today` (rolling 7 days) |
| `period=month` (default) | `YYYY-MM-01 → today` |
| `period=custom&from_date=...&to_date=...` | Exact `from_date → to_date` (rejects `from_date > to_date` with `400 INVALID_DATE_RANGE`) |

---

## 6. API Endpoints & Query Parameters

All 8 endpoints require `authenticate` and `authorizeRoles("admin")`.

| Method & Path | Query Parameters | Purpose |
|---|---|---|
| `GET /api/v1/dashboard/overview` | — | Combined employee, task, issue, and today's attendance stats |
| `GET /api/v1/dashboard/attendance-summary` | — | Today's attendance breakdown |
| `GET /api/v1/dashboard/task-summary` | `period`, `from_date`, `to_date` | Task statistics (all-time or filtered) |
| `GET /api/v1/reports/employees` | `period`, `from_date`, `to_date` | Performance summary for all employees |
| `GET /api/v1/reports/employees/:id` | `period`, `from_date`, `to_date` | Performance summary for one employee |
| `GET /api/v1/reports/tasks` | `period`, `from_date`, `to_date`, `assigned_to`, `priority`, `status` | Detailed task report & rates |
| `GET /api/v1/reports/attendance` | `period`, `from_date`, `to_date`, `user_id` | Attendance summary, daily & employee breakdown |
| `GET /api/v1/reports/issues` | `period`, `from_date`, `to_date`, `assigned_to`, `status` | Issue report & completion rate |

---

## 7. Database Tables & Relationships Used

Reads from existing tables with no schema changes:
- `users` (`role`, `is_active`, `name`, `employee_code`, `designation`)
- `tasks` (`assigned_to`, `priority`, `status`, `start_date`, `due_at`, `issue_id`)
- `task_updates` (`user_id`, `status`, `created_at`)
- `attendance` (`user_id`, `date`, `is_late`, `check_in_time`, `check_out_time`)
- `issues` (`assigned_to`, `status`, `due_at`, `created_at`)

---

## 8. Authorization Requirements

Every endpoint under `/api/v1/dashboard` and `/api/v1/reports` enforces `authenticate` + `authorizeRoles("admin")`. Employee tokens receive `403 FORBIDDEN`.

---

## 9. Testing Scenarios & Results

Tested end-to-end against the live Express app and SQLite DB using the real Admin account (left untouched; all temporary employees, tasks, issues, attendance rows, and test tokens cleaned up):

| Scenario | Result |
|---|---|
| Empty custom date range (`2020-01-01` → `2020-01-31`) returns `0`s; inverted range returns `400 INVALID_DATE_RANGE` | PASS |
| All 8 dashboard/report endpoints reject employee token (`403`) | PASS |
| Dashboard overview matches `/dashboard/task-summary` & `/dashboard/attendance-summary` | PASS |
| Employee performance separates `submitted` vs `approved`, `submitted` vs `overdue`, and `rejection_requested` vs `rejection_approved` | PASS |
| Task report (`approval_rate_percent: 25%` for 1 approved of 4) | PASS |
| Attendance report (`incomplete_days: 1`, `currently_working: 1`) | PASS |
| Issue report counts converted issue once (`total: 1`, no double-count) | PASS |

## Related Documents

- [Database Schema & Migrations](./database.md)
- [Task Management](./task-management.md)
- [Attendance Management](./attendance-management.md)
- [Issue Management](./issue-management.md)
