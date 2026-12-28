# Issue Management

## 1. Issue Reporting Workflow

Employees report workplace or field issues via `POST /api/v1/issues`. The backend automatically sets `reported_by = req.user.id` and `status = 'reported'` (ignoring any client-supplied reporter ID).

### Related Files

| File | Responsibility |
|---|---|
| `backend/src/db/migrations/002_update_issues_status_check.sql` | Updates `issues.status` CHECK constraint to support `in_progress` and `completed` |
| `backend/src/middleware/upload.ts` | `issueImageUpload` (Multer local storage under `<UPLOAD_DIR>/issues/`, JPEG/PNG/WebP, max 5 MB) |
| `backend/src/repositories/issue.repository.ts` | Filtered listing, `findDirectAssignedForEmployee`, `findLinkedTask`, transactional assign/resolve |
| `backend/src/validators/issue.validator.ts` | Zod schemas for reporting, assigning, converting to task, and query filters |
| `backend/src/services/issue.service.ts` | Reporting, assignment, direct workflow, task conversion, attachments, notifications |
| `backend/src/controllers/issue.controller.ts` | HTTP controllers using `asyncHandler` and `sendSuccess` |
| `backend/src/routes/issue.routes.ts` | Registers `/api/v1/issues/*` |
| `backend/src/routes/file.routes.ts` | Protected `GET /api/v1/files/issue/:attachmentId` |
| `backend/src/services/task.service.ts` | Unified `my-tasks` endpoint + task-to-issue status synchronization |

---

## 2. Issue Attachment Handling

- Uploaded via `POST /api/v1/issues/:id/attachments` (`multipart/form-data`, field name `photos`, max 5 images × 5 MB).
- Validates MIME type (`image/jpeg`, `image/png`, `image/webp`) and stores relative paths (`issues/<uuid><ext>`) in `issue_attachments`.
- Served securely via `GET /api/v1/files/issue/:attachmentId` (allowed for `admin`, `reported_by`, or `assigned_to`).
- Orphaned uploads are deleted if validation, authorization, or DB insert fails.

---

## 3. Admin Issue Management

Admin retrieves all issues via `GET /api/v1/issues` with support for:
- `search` (matches `title` or `description`)
- `status` (`reported`, `assigned`, `in_progress`, `completed`, `resolved`, `closed`)
- `assigned_to`, `reported_by`
- `from_date`, `to_date` (`YYYY-MM-DD`)
- `page` and `limit`

---

## 4. Issue Assignment & Deadlines

Admin assigns an issue to an active employee via `PATCH /api/v1/issues/:id/assign` with `{ assigned_to, due_at? }`. Reuses existing `issues.assigned_to` and `issues.due_at` columns and sets `status = 'assigned'`.

---

## 5. Issue Status Lifecycle

```text
reported → assigned → in_progress → completed
```

*(Migration `002_update_issues_status_check.sql` retains `'resolved'` and `'closed'` for backward compatibility while enabling the agreed reporter-facing statuses.)*

---

## 6. Employee Issue Handling

- Assigned employee views issues via `GET /api/v1/issues/assigned`.
- Starts work via `PATCH /api/v1/issues/:id/start` (`assigned → in_progress`).
- Completes work via `PATCH /api/v1/issues/:id/complete` (`in_progress → completed`).
- Employees cannot modify `reported_by`, reassign issues, or act on issues assigned to someone else.

---

## 7. My Tasks Integration

`GET /api/v1/tasks/my-tasks` combines:
- Regular tasks assigned to the employee (`item_type: "task"`)
- Directly assigned issues that have **not** been converted into a formal task (`item_type: "issue"`)

Issues and tasks remain separate database records; converted issues appear only once (as their linked task) to prevent duplicate entries.

---

## 8. Reporter-Side Tracking

- Original reporter tracks issues via `GET /api/v1/issues/my-issues` and `GET /api/v1/issues/:id`.
- Sees current status, reporter name, attachments, and basic `linked_task` summary (`id`, `title`, `status`, `due_at`).
- Internal task notes and rejection discussions are **never** exposed to the reporter.
- Reporter cannot assign, start, or complete the issue unless they are also the assigned worker.

---

## 9. Issue-to-Task Conversion

Admin converts an issue into a formal task via `POST /api/v1/issues/:id/convert-to-task`:
1. Validates the issue exists and has not already been converted (`409 ISSUE_ALREADY_CONVERTED`).
2. Inside `runInTransaction()`, creates a `tasks` row with `issue_id = issue.id` and an initial `task_updates` entry.
3. Updates the original issue's `assigned_to`, `due_at`, and `status = 'assigned'` (no duplicate issue row created).

---

## 10. Task and Issue Status Synchronization

When a task is linked via `tasks.issue_id`, `task.service.ts` synchronizes the reporter-facing issue status automatically:

| Task Event | Linked Issue Status |
|---|---|
| Task created / assigned / reassigned | `assigned` |
| Task started | `in_progress` |
| Task submitted | `completed` |
| Admin requests changes | `in_progress` |
| Admin approves task | `completed` |

Tasks retain their own lifecycle (`assigned`, `accepted`, `rejected`, `in_progress`, `submitted`, `approved`).

---

## 11. Notification Integration

Dispatched via `notificationService.dispatchSafely()` after SQLite commits:
- **Reported:** `issue_reported` to Admin(s) and reporter confirmation.
- **Assigned / converted:** `issue_assigned` (or `task_assigned`) to assignee + `issue_status_updated` to reporter.
- **Started:** `issue_in_progress` to Admin(s) and reporter.
- **Completed:** `issue_completed` to Admin(s) and reporter.

Internal rejection discussions are never sent to the original reporter.

---

## 12. API Endpoints (`/api/v1/issues` & `/api/v1/files`)

| Method & Path | Role | Purpose |
|---|---|---|
| `POST /api/v1/issues` | `employee` | Report a new issue |
| `GET /api/v1/issues` | `admin` | List/search/filter all issues |
| `GET /api/v1/issues/my-issues` | `employee` | Retrieve reporter's own issues |
| `GET /api/v1/issues/assigned` | `employee` | Retrieve issues assigned to employee |
| `GET /api/v1/issues/:id` | `admin`, reporter, or assignee | Issue details, attachments, linked task summary |
| `PATCH /api/v1/issues/:id/assign` | `admin` | Assign issue & optional deadline |
| `PATCH /api/v1/issues/:id/start` | assignee (`employee`) | Move `assigned → in_progress` |
| `PATCH /api/v1/issues/:id/complete` | assignee (`employee`) | Move `in_progress → completed` |
| `POST /api/v1/issues/:id/attachments` | `admin`, reporter, or assignee | Upload photos (`photos`, max 5 × 5 MB) |
| `POST /api/v1/issues/:id/convert-to-task` | `admin` | Convert issue into linked task |
| `GET /api/v1/files/issue/:attachmentId` | `admin`, reporter, or assignee | Serve issue attachment image |

*(Static routes `/my-issues` and `/assigned` are registered before `/:id`.)*

---

## 13. Database Relationships

- **`issues`**: `reported_by` FK → `users.id`, `assigned_to` FK → `users.id` (nullable).
- **`issue_attachments`**: `issue_id` FK → `issues.id` (`ON DELETE CASCADE`).
- **`tasks.issue_id`**: FK → `issues.id` (nullable), linking converted tasks back to the original issue.

---

## 14. Validation & Authorization

- Zod validates all request bodies, query filters, and `:id` params (`issue.validator.ts`).
- `authenticate` protects all routes; `authorizeRoles('admin')` protects listing, assignment, and conversion.
- Ownership checks prevent cross-employee reads, updates, or file access (`403 FORBIDDEN`).

---

## 15. Testing Results

Tested end-to-end against the live Express app and SQLite DB after applying migration `002_update_issues_status_check.sql`, using the real Admin account (left untouched; all temporary records, files, notifications, and test tokens cleaned up):

| Test Scenario | Result |
|---|---|
| Post-migration `PRAGMA integrity_check` (`ok`) & `foreign_key_check` (`[]`) | PASS |
| Report issue + Multer photo attachment | PASS (`201`) |
| Protected issue attachment access (reporter & admin `200`, bystander `403`) | PASS |
| Admin list/search + employee blocked from Admin list/assign (`403`) | PASS |
| Assign direct issue → appears in unified `GET /api/v1/tasks/my-tasks` (`item_type: "issue"`) | PASS |
| Reporter blocked from starting (`403`); worker `start → complete`; reporter tracks in `my-issues` | PASS |
| Convert issue to task + duplicate conversion blocked (`409 ISSUE_ALREADY_CONVERTED`) | PASS |
| Converted issue shown once in `my-tasks` as task only | PASS |
| Task → Issue status sync (`start → in_progress`, `submit → completed`, `request_changes → in_progress`, `approve → completed`) | PASS |
| Issue notifications delivered to Admin, Worker, and Reporter | PASS |

## Related Documents

- [Database Schema & Migrations](./database.md)
- [Task Management](./task-management.md)
- [Notification Management](./notification-management.md)
- [Attendance Management](./attendance-management.md)
