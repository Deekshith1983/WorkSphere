# Task Management

## 1. Task Management Overview

The Task Management module lets the **Admin** (web console) create, assign, reassign, filter, and review field tasks, and lets **Employees** (mobile app) view assigned tasks, accept or request rejection, track progress, upload proof photos, and submit work. It uses **Node.js, Express.js, TypeScript, `better-sqlite3`, Zod, and Multer**, reusing the existing authentication, authorization, and repository layers with **no schema changes**.

### Related Files

| File | Responsibility |
|---|---|
| `backend/src/middleware/upload.ts` | Multer disk uploader for task images (`JPEG`, `PNG`, `WebP`, max `5 MB`, server UUID filenames) |
| `backend/src/repositories/task.repository.ts` | Filtered task queries, transactional transitions, rejection event queries, monthly count, attachments |
| `backend/src/validators/task.validator.ts` | Zod schemas for all task creation, update, assignment, rejection, progress, review, and query inputs |
| `backend/src/services/task.service.ts` | Lifecycle rules, 1/month rejection policy, overdue computation, file access/cleanup, issue sync |
| `backend/src/controllers/task.controller.ts` | HTTP controllers using `asyncHandler` and `sendSuccess` |
| `backend/src/routes/task.routes.ts` | Registers `/api/v1/tasks/*` with `authenticate` and `authorizeRoles` |
| `backend/src/routes/file.routes.ts` | Serves `/api/v1/files/task/:attachmentId` after ownership/admin & path-traversal checks |
| `backend/src/middleware/errorHandler.ts` | Maps Multer upload errors (`LIMIT_FILE_SIZE`, `LIMIT_FILE_COUNT`) to `400` responses |

---

## 2. Task Creation & Assignment Workflow

1. Admin submits `title`, optional `description`, `assigned_to` (must be an active `employee`), `priority` (`High`, `Medium`, `Low`), `start_date` (`YYYY-MM-DD`), `due_at`, optional geofence (`latitude`, `longitude`, `radius_m`), and optional `issue_id`.
2. Inside `taskRepository.createWithInitialUpdate()`, the task row and its initial `task_updates` record (`status = 'assigned'`) are inserted atomically.
3. Admin can reassign any task via `PATCH /api/v1/tasks/:id/assign`. `taskRepository.reassignWithUpdate()` updates `assigned_to`, resets `status = 'assigned'`, and logs the change in `task_updates`.

---

## 3. Task Lifecycle & Status Transitions

```text
assigned → accepted → in_progress → submitted → approved
```

- **Request changes:** `submitted → in_progress` (employee resumes work and resubmits).
- **Approved rejection:** releases employee (`assigned_to = NULL`, `status = 'rejected'`). Admin can then reassign (`status → 'assigned'`).
- **Pending/denied rejection requests** are stored as `task_updates` events and kept **separate** from `tasks.status`.

---

## 4. Employee Rejection Eligibility Rules

| Priority | Can Request Rejection? |
|---|---|
| `High` | **No** (`400 HIGH_PRIORITY_NOT_REJECTABLE`) |
| `Medium` | **Yes** |
| `Low` | **Yes** |

- Only the assigned employee can request rejection.
- Task must currently be in `assigned` status.
- A **mandatory `reason`** (min 5 chars) is required.
- Duplicate pending requests on the same task are blocked (`409 REJECTION_ALREADY_PENDING`).
- Submitting a request does **not** release the employee or change `tasks.status`.

---

## 5. Monthly Rejection Limit (Revised Policy: 1 / Month)

- **Maximum:** **1 Admin-approved assignment rejection per employee per calendar month** (UTC `YYYY-MM`).
- Enforced strictly server-side from `task_updates`—never from a client counter:
  ```sql
  SELECT COUNT(*) AS total FROM task_updates
  WHERE user_id = ?
    AND status = 'rejection_approved'
    AND strftime('%Y-%m', created_at) = ?
  ```
- Only **`rejection_approved`** events count (based on the Admin approval date `created_at`).
- Denied requests (`rejection_denied`) never consume the monthly allowance.
- The allowance resets automatically at the start of the next calendar month.
- Both request submission and Admin approval check the count inside `runInTransaction()`, which runs synchronously in `better-sqlite3` and prevents concurrent requests from exceeding the limit.

---

## 6. Admin Approval & Denial Workflow

Admin reviews a pending rejection via `PATCH /api/v1/tasks/:id/rejection-decision` with `{ decision: "approve" | "deny", note? }`:

- **Approve:**
  1. Re-verifies the employee has fewer than 1 approved rejection in the current calendar month.
  2. Records `task_updates` row with `status = 'rejection_approved'` and `user_id = requestingEmployeeId`.
  3. Releases the employee (`tasks.assigned_to = NULL`, `tasks.status = 'rejected'`).
  4. Admin can now reassign the task via `PATCH /api/v1/tasks/:id/assign`.
- **Deny:**
  1. Records `task_updates` row with `status = 'rejection_denied'` and `user_id = requestingEmployeeId`.
  2. Leaves `tasks.assigned_to` and `tasks.status` unchanged.
  3. Does not increment the monthly rejection count.

---

## 7. Progress Tracking

- Employee starts an `accepted` task via `PATCH /api/v1/tasks/:id/start` (`status → 'in_progress'`).
- Employee adds notes while `in_progress` via `POST /api/v1/tasks/:id/updates`.
- Every lifecycle transition, progress note, reassignment, rejection request, rejection decision, and review is stored in `task_updates` and returned by `GET /api/v1/tasks/:id/updates`.

---

## 8. Photo Attachment Handling

- Uploaded via `POST /api/v1/tasks/:id/attachments` (`multipart/form-data`, field name `photos`, up to 5 images per request).
- **Local storage only** (no Firebase Storage): stored under `<UPLOAD_DIR>/tasks/<uuid><ext>`.
- Validates MIME type (`image/jpeg`, `image/png`, `image/webp`) and size (`5 MB` max).
- Stores only the relative path (`tasks/<uuid><ext>`) in `task_attachments.file_path`.
- On ownership failure or DB error, Multer-written files are cleaned up from disk.
- Served securely via `GET /api/v1/files/task/:attachmentId` with `authenticate`, ownership/admin check, path-traversal guard, `Cache-Control: private, max-age=300`, and `X-Content-Type-Options: nosniff`.

---

## 9. Work Submission & Admin Review

- Employee submits an `in_progress` task via `POST /api/v1/tasks/:id/submit` (`status → 'submitted'`).
- Admin reviews via `PATCH /api/v1/tasks/:id/review`:
  - `decision: "approve"` → marks task `'approved'`. If `task.issue_id` is set, atomically marks the linked issue `'resolved'` via `issueRepository.approveTaskAndResolveIssue()`.
  - `decision: "request_changes"` → returns task to `'in_progress'` with feedback logged in `task_updates`.

---

## 10. Overdue Task Rules

Overdue is calculated **dynamically** (no extra column or table needed):

```ts
is_overdue = !["submitted", "approved"].includes(task.status) && new Date(task.due_at).getTime() < Date.now()
```

- Tasks past `due_at` and not submitted/approved return `is_overdue: true`.
- `submitted` tasks awaiting review and `approved` tasks are **never** marked overdue.
- Filterable on list endpoints via `?overdue=true` or `?overdue=false`.

---

## 11. API Endpoints (`/api/v1/tasks` & `/api/v1/files`)

| Method & Path | Role | Purpose |
|---|---|---|
| `POST /api/v1/tasks` | `admin` | Create and assign a task |
| `GET /api/v1/tasks` | `admin` | List/filter/search tasks (`assigned_to`, `priority`, `status`, `due_before`, `due_after`, `search`, `overdue`, `page`, `limit`) |
| `GET /api/v1/tasks/my-tasks` | `employee` | List employee's assigned tasks (registered before `/:id`) |
| `GET /api/v1/tasks/:id` | `admin` or assignee | Task details, `is_overdue`, `rejection_status`, updates, attachments |
| `PUT /api/v1/tasks/:id` | `admin` | Update task fields |
| `PATCH /api/v1/tasks/:id/assign` | `admin` | Assign or reassign task (logs history) |
| `PATCH /api/v1/tasks/:id/accept` | `employee` | Accept assigned task |
| `POST /api/v1/tasks/:id/rejection-request` | `employee` | Submit rejection request with mandatory reason |
| `PATCH /api/v1/tasks/:id/rejection-decision` | `admin` | Approve or deny pending rejection request |
| `PATCH /api/v1/tasks/:id/start` | `employee` | Start accepted task |
| `POST /api/v1/tasks/:id/updates` | `employee` | Add progress note |
| `POST /api/v1/tasks/:id/attachments` | `employee` | Upload proof photos (`photos`, max 5 × 5 MB) |
| `POST /api/v1/tasks/:id/submit` | `employee` | Submit completed work |
| `PATCH /api/v1/tasks/:id/review` | `admin` | Approve or request changes |
| `GET /api/v1/tasks/:id/updates` | `admin` or assignee | Retrieve full task history |
| `GET /api/v1/files/task/:attachmentId` | `admin` or assignee | Serve task attachment image securely |

---

## 12. Database Relationships

Uses the existing 3 tables with no schema changes:
- **`tasks`**: `created_by` → `users.id`, `assigned_to` → `users.id` (nullable), `issue_id` → `issues.id` (nullable).
- **`task_updates`**: `task_id` → `tasks.id` (`ON DELETE CASCADE`), `user_id` → `users.id`. Records lifecycle transitions, progress notes, and rejection workflow events (`rejection_requested`, `rejection_approved`, `rejection_denied`).
- **`task_attachments`**: `task_id` → `tasks.id` (`ON DELETE CASCADE`). Stores relative paths to local image uploads.

---

## 13. Validation & Authorization Rules

- All request bodies, query params, and `:id` params are validated with Zod (`task.validator.ts`).
- `authenticate` runs on all `/api/v1/tasks` and `/api/v1/files` routes.
- Employees cannot access other employees' tasks, history, or files (`403 FORBIDDEN`).
- Employees cannot assign, reassign, decide rejections, or review/approve tasks (`403 FORBIDDEN`).

---

## 14. Testing Scenarios & Results

Tested end-to-end against the live Express app and SQLite database using the real Admin account (left untouched; all temporary employees, tasks, files, and test tokens cleaned up):

| Scenario | Result |
|---|---|
| Admin creates High, Medium, Low, and past-due tasks | PASS (`201`) |
| Dynamic overdue flag & `?overdue=true` filter | PASS |
| High-priority rejection request blocked | PASS (`400 HIGH_PRIORITY_NOT_REJECTABLE`) |
| Missing/short rejection reason rejected | PASS (`400`) |
| Medium rejection request → Admin denies (stays assigned, quota unaffected) | PASS (`200`) |
| Low rejection request → Admin approves (employee released, counts as 1/1) | PASS (`200`) |
| Second rejection in same calendar month blocked | PASS (`409 REJECTION_LIMIT_REACHED`) |
| Reassign rejected task to another employee | PASS (`200`) |
| Next calendar month allowance reset (previous-month approval timestamp) | PASS (`200`) |
| Accept → Start → Progress note → Multer upload → Protected file serving | PASS (`200` / `201` / `403` for non-owner) |
| Submit → Employee self-approve blocked (`403`) → Request changes → Resubmit → Approve | PASS |
| Cross-employee task & history access blocked | PASS (`403`) |

## Related Documents

- [Database Schema & Migrations](./database.md)
- [Database Query Layer](./database-query-layer.md)
- [API Foundation](./api-foundation.md)
- [Authentication & Authorization](./authentication-authorization.md)
- [Employee Management](./employee-management.md)
