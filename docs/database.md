# Database & Migrations

## 1. Purpose & Overview

WorkSphere uses **SQLite** directly via **`better-sqlite3`** inside a **Node.js + Express.js + TypeScript** backend, with plain versioned **SQL migrations** . It stores all core application data across **12 tables** organized into 8 modules:

| Module | Tables | Count |
|---|---|---:|
| User management | `users` | 1 |
| Task management | `tasks`, `task_updates`, `task_attachments` | 3 |
| Attendance | `attendance` | 1 |
| Issue management | `issues`, `issue_attachments` | 2 |
| Notifications | `notifications`, `announcements` | 2 |
| Device management | `device_tokens` | 1 |
| Security | `revoked_tokens` | 1 |
| Office configuration | `office_settings` | 1 |
| **Total** | | **12** |

---

## 2. Related Components & Files

- `backend/package.json` — Dependencies (`express`, `better-sqlite3`, `cors`, `dotenv`, `bcrypt`, `jsonwebtoken`, `zod`, `multer`, `firebase-admin`, `node-cron`) and dev dependencies (`typescript`, `tsx`, `@types/better-sqlite3`, etc.).
- `backend/tsconfig.json` — TypeScript compiler configuration (`src/` → `dist/`).
- `backend/.env.example` — Environment template (`PORT`, `NODE_ENV`, `DATABASE_PATH`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `UPLOAD_DIR`).
- `backend/src/config/env.ts` — Loads and exposes environment variables via `dotenv`.
- `backend/src/db/index.ts` — Opens the SQLite database file (`DATABASE_PATH`, default `data/worksphere.db`) and enforces:
  - `PRAGMA foreign_keys = ON`
  - `PRAGMA journal_mode = WAL`
  - `PRAGMA busy_timeout = 5000`
- `backend/src/db/migrate.ts` — Versioned SQL migration runner. Tracks applied files in `schema_migrations` and runs each new `*.sql` file inside a transaction.
- `backend/src/db/migrations/001_initial_schema.sql` — Initial SQL schema creating all 12 tables with native SQLite `CHECK`, `UNIQUE`, and `FOREIGN KEY` constraints.
- `backend/src/app.ts` — Express application setup with CORS, JSON parsing, `GET /api/v1/health`, 404 handler, and centralized error handler.
- `backend/src/server.ts` — Creates upload folder, runs pending SQL migrations, starts the HTTP server, and cleanly closes SQLite on shutdown.

---

## 3. Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o{ tasks : "assigned_to"
    users ||--o{ tasks : "created_by"
    users ||--o{ task_updates : "user_id"
    users ||--o{ attendance : "user_id"
    users ||--o{ issues : "reported_by"
    users ||--o{ issues : "assigned_to"
    users ||--o{ notifications : "user_id"
    users ||--o{ announcements : "sent_by"
    users ||--o{ device_tokens : "user_id"

    issues ||--o{ tasks : "issue_id"
    issues ||--o{ issue_attachments : "issue_id"

    tasks ||--o{ task_updates : "task_id"
    tasks ||--o{ task_attachments : "task_id"

    announcements ||--o{ notifications : "announcement_id"
```

---

## 4. Complete Table Schemas

### Table 1: `users`
Stores Admin (who also serves as manager, web console only) and Employee (mobile app only) accounts.

| Column | Data Type | Nullable | Default | Constraints / Notes |
|---|---|---|---|---|
| `id` | `INTEGER` | NO | Auto Inc | **PK** |
| `employee_code` | `VARCHAR(30)` | YES | `NULL` | **UNIQUE**; optional (`NULL`) for Admin |
| `name` | `VARCHAR(120)` | NO | — | — |
| `email` | `VARCHAR(150)` | NO | — | **UNIQUE** |
| `phone` | `VARCHAR(20)` | YES | `NULL` | — |
| `password_hash` | `VARCHAR(255)` | NO | — | `bcrypt` hash (never plain text) |
| `role` | `VARCHAR(20)` | NO | — | **CHECK** (`role IN ('admin', 'employee')`) |
| `designation` | `VARCHAR(100)` | YES | `NULL` | — |
| `device_id` | `VARCHAR(255)` | YES | `NULL` | Bound mobile device identifier |
| `profile_photo_path` | `VARCHAR(500)` | YES | `NULL` | Relative path to profile photo (added in migration `003_add_profile_photo_path.sql`) |
| `is_active` | `BOOLEAN` | NO | `1` (true) | Deactivating blocks access |

**Relationships:** One-to-many with `tasks` (`assigned_to`, `created_by`), `task_updates`, `attendance`, `issues` (`reported_by`, `assigned_to`), `notifications`, `announcements`, and `device_tokens`.

---

### Table 2: `tasks`
Stores field tasks assigned by Admin.

| Column | Data Type | Nullable | Default | Constraints / Notes |
|---|---|---|---|---|
| `id` | `INTEGER` | NO | Auto Inc | **PK** |
| `title` | `VARCHAR(200)` | NO | — | — |
| `description` | `TEXT` | YES | `NULL` | — |
| `assigned_to` | `INTEGER` | YES | `NULL` | **FK** → `users.id` |
| `created_by` | `INTEGER` | NO | — | **FK** → `users.id` |
| `priority` | `VARCHAR(20)` | NO | — | **CHECK** (`priority IN ('High', 'Medium', 'Low')`) |
| `start_date` | `DATE` | NO | — | Start of attendance window |
| `due_at` | `DATETIME` | NO | — | Task deadline |
| `status` | `VARCHAR(30)` | NO | `'assigned'` | **CHECK** (`status IN ('assigned', 'accepted', 'rejected', 'in_progress', 'submitted', 'approved')`) |
| `latitude` | `REAL` | YES | `NULL` | Optional task site latitude |
| `longitude` | `REAL` | YES | `NULL` | Optional task site longitude |
| `radius_m` | `INTEGER` | YES | `NULL` | Optional geofence radius (meters) |
| `issue_id` | `INTEGER` | YES | `NULL` | **FK** → `issues.id` (if converted from an issue) |

**Business rules:**
- Status flow: `assigned → accepted → in_progress → submitted → approved`.
- Requesting changes returns the task to `in_progress`.
- **Overdue** is computed dynamically from `due_at` and submission status rather than stored as a separate status.
- **Rejection workflow:**
  - Employees can reject eligible assignments with a **mandatory reason**.
  - **High-priority (`'High'`) tasks cannot be rejected.**
  - Maximum of **2 admin-approved assignment rejections per calendar month** per employee.
  - Admin reviews rejection requests and decides whether to accept or deny them.

**Relationships:** Belongs to `users` (`assigned_to`, `created_by`) and optionally `issues`. One-to-many with `task_updates` and `task_attachments` (`ON DELETE CASCADE`).

---

### Table 3: `task_updates`
Stores task status transitions, progress notes, rejection requests/reviews, and admin feedback.

| Column | Data Type | Nullable | Default | Constraints / Notes |
|---|---|---|---|---|
| `id` | `INTEGER` | NO | Auto Inc | **PK** |
| `task_id` | `INTEGER` | NO | — | **FK** → `tasks.id` (`ON DELETE CASCADE`) |
| `user_id` | `INTEGER` | NO | — | **FK** → `users.id` |
| `status` | `VARCHAR(30)` | NO | — | Task status or rejection event status |
| `note` | `TEXT` | YES | `NULL` | Progress note / rejection reason / feedback |
| `created_at` | `DATETIME` | NO | `CURRENT_TIMESTAMP` | Timestamp |

**Relationships:** Belongs to `tasks` and `users`.

---

### Table 4: `task_attachments`
Stores relative paths to task proof photos uploaded via Multer.

| Column | Data Type | Nullable | Default | Constraints / Notes |
|---|---|---|---|---|
| `id` | `INTEGER` | NO | Auto Inc | **PK** |
| `task_id` | `INTEGER` | NO | — | **FK** → `tasks.id` (`ON DELETE CASCADE`) |
| `file_path` | `VARCHAR(500)` | NO | — | Relative path inside `UPLOAD_DIR` |
| `uploaded_at` | `DATETIME` | NO | `CURRENT_TIMESTAMP` | Upload timestamp |

**Relationships:** Belongs to `tasks`.

---

### Table 5: `attendance`
Stores daily employee check-in and check-out logs, GPS coordinates, live selfie paths, and late status.

| Column | Data Type | Nullable | Default | Constraints / Notes |
|---|---|---|---|---|
| `id` | `INTEGER` | NO | Auto Inc | **PK** |
| `user_id` | `INTEGER` | NO | — | **FK** → `users.id` |
| `date` | `DATE` | NO | — | Attendance day |
| `is_late` | `BOOLEAN` | NO | `0` (false) | Computed vs `office_settings.start_time` |
| `check_in_time` | `DATETIME` | YES | `NULL` | Server-recorded timestamp |
| `check_in_latitude` | `REAL` | YES | `NULL` | GPS latitude at check-in |
| `check_in_longitude` | `REAL` | YES | `NULL` | GPS longitude at check-in |
| `check_in_selfie_path` | `VARCHAR(500)` | YES | `NULL` | Relative path to check-in selfie |
| `check_out_time` | `DATETIME` | YES | `NULL` | Server-recorded timestamp |
| `check_out_latitude` | `REAL` | YES | `NULL` | GPS latitude at check-out |
| `check_out_longitude` | `REAL` | YES | `NULL` | GPS longitude at check-out |
| `check_out_selfie_path` | `VARCHAR(500)` | YES | `NULL` | Relative path to check-out selfie |

**Constraints:** `UNIQUE (user_id, date)` — guarantees at most one attendance record per employee per day.

**Relationships:** Belongs to `users`.

---

### Table 6: `issues`
Stores issues reported by employees and optionally assigned by Admin for resolution.

| Column | Data Type | Nullable | Default | Constraints / Notes |
|---|---|---|---|---|
| `id` | `INTEGER` | NO | Auto Inc | **PK** |
| `reported_by` | `INTEGER` | NO | — | **FK** → `users.id` |
| `assigned_to` | `INTEGER` | YES | `NULL` | **FK** → `users.id` |
| `title` | `VARCHAR(200)` | NO | — | — |
| `description` | `TEXT` | YES | `NULL` | — |
| `latitude` | `REAL` | YES | `NULL` | Location latitude |
| `longitude` | `REAL` | YES | `NULL` | Location longitude |
| `status` | `VARCHAR(30)` | NO | `'reported'` | **CHECK** (`status IN ('reported', 'assigned', 'resolved', 'closed')`) |
| `due_at` | `DATETIME` | YES | `NULL` | Resolution deadline |
| `created_at` | `DATETIME` | NO | `CURRENT_TIMESTAMP` | Report timestamp |

**Business rules:**
- Assigned issues appear in the employee's **My Tasks** list with deadlines.
- Original reporters can track their reported issue status.
- Issue status and task status are maintained **separately** and synchronized where appropriate (e.g., approving the linked task marks the issue `resolved`).

**Relationships:** Belongs to `users` (`reported_by`, `assigned_to`). One-to-many with `issue_attachments` (`ON DELETE CASCADE`) and `tasks`.

---

### Table 7: `issue_attachments`
Stores relative paths to photos attached to reported issues.

| Column | Data Type | Nullable | Default | Constraints / Notes |
|---|---|---|---|---|
| `id` | `INTEGER` | NO | Auto Inc | **PK** |
| `issue_id` | `INTEGER` | NO | — | **FK** → `issues.id` (`ON DELETE CASCADE`) |
| `file_path` | `VARCHAR(500)` | NO | — | Relative path inside `UPLOAD_DIR` |
| `uploaded_at` | `DATETIME` | NO | `CURRENT_TIMESTAMP` | Upload timestamp |

**Relationships:** Belongs to `issues`.

---

### Table 8: `announcements`
Stores announcements published by Admin to all employees or an individual employee.

| Column | Data Type | Nullable | Default | Constraints / Notes |
|---|---|---|---|---|
| `id` | `INTEGER` | NO | Auto Inc | **PK** |
| `sent_by` | `INTEGER` | NO | — | **FK** → `users.id` |
| `target_type` | `VARCHAR(20)` | NO | — | **CHECK** (`target_type IN ('all', 'individual')`) |
| `target_id` | `INTEGER` | YES | `NULL` | Target `users.id` when `'individual'` |
| `title` | `VARCHAR(200)` | NO | — | — |
| `body` | `TEXT` | NO | — | — |
| `created_at` | `DATETIME` | NO | `CURRENT_TIMESTAMP` | Publish timestamp |

**Relationships:** Belongs to `users` (`sent_by`). One-to-many with `notifications`.

---

### Table 9: `notifications`
Stores per-user in-app notifications (task/issue events, attendance reminders, announcements).

| Column | Data Type | Nullable | Default | Constraints / Notes |
|---|---|---|---|---|
| `id` | `INTEGER` | NO | Auto Inc | **PK** |
| `user_id` | `INTEGER` | NO | — | **FK** → `users.id` |
| `announcement_id` | `INTEGER` | YES | `NULL` | **FK** → `announcements.id` |
| `type` | `VARCHAR(50)` | NO | — | Notification type |
| `title` | `VARCHAR(200)` | NO | — | — |
| `body` | `TEXT` | NO | — | — |
| `related_id` | `INTEGER` | YES | `NULL` | Optional related entity ID |
| `is_read` | `BOOLEAN` | NO | `0` (false) | Read flag |
| `created_at` | `DATETIME` | NO | `CURRENT_TIMESTAMP` | Creation timestamp |

**Relationships:** Belongs to `users` and optionally `announcements`.

---

### Table 10: `device_tokens`
Stores Firebase Cloud Messaging (FCM) registration tokens for push notifications.

| Column | Data Type | Nullable | Default | Constraints / Notes |
|---|---|---|---|---|
| `id` | `INTEGER` | NO | Auto Inc | **PK** |
| `user_id` | `INTEGER` | NO | — | **FK** → `users.id` (`ON DELETE CASCADE`) |
| `fcm_token` | `VARCHAR(500)` | NO | — | **UNIQUE** |

**Relationships:** Belongs to `users`.

---

### Table 11: `revoked_tokens`
Stores revoked JWT identifiers (`jti`) checked on authenticated requests.

| Column | Data Type | Nullable | Default | Constraints / Notes |
|---|---|---|---|---|
| `id` | `INTEGER` | NO | Auto Inc | **PK** |
| `jti` | `VARCHAR(255)` | NO | — | **UNIQUE** |
| `revoked_at` | `DATETIME` | NO | `CURRENT_TIMESTAMP` | Revocation timestamp |

**Relationships:** Standalone lookup table queried by JWT auth middleware.

---

### Table 12: `office_settings`
Stores the default office geofence and work start time when an employee has no active task location.

| Column | Data Type | Nullable | Default | Constraints / Notes |
|---|---|---|---|---|
| `id` | `INTEGER` | NO | Auto Inc | **PK** |
| `latitude` | `REAL` | NO | — | Office latitude |
| `longitude` | `REAL` | NO | — | Office longitude |
| `radius_m` | `INTEGER` | NO | — | Allowed radius in meters |
| `start_time` | `TIME` | NO | — | Late cutoff time (`HH:mm:ss`) |

**Relationships:** Standalone configuration table referenced by attendance checks and `node-cron` reminders.

---

## 5. Connections to Features & API Endpoints

| Feature / API Module | Primary Tables Used | Cross-Feature Links |
|---|---|---|
| **Health** (`GET /api/v1/health`) | — | Confirms SQLite connectivity (`SELECT 1`). |
| **Auth** (`/auth/*`) | `users`, `revoked_tokens`, `device_tokens` | Device check on employee login; revokes `jti` and clears FCM token on logout. |
| **Employees** (`/employees/*`) | `users`, `tasks`, `device_tokens`, `revoked_tokens` | Deactivation and device reset unlink `device_id` and revoke active sessions. |
| **Tasks** (`/tasks/*`) | `tasks`, `task_updates`, `task_attachments`, `attendance`, `issues`, `notifications` | Approving a task linked via `issue_id` marks the issue `resolved`; enforces rejection workflow rules. |
| **Attendance** (`/attendance/*`) | `attendance`, `tasks`, `office_settings`, `users` | Checks distance against active task site or `office_settings`; late status uses `office_settings.start_time`. |
| **Issues** (`/issues/*`) | `issues`, `issue_attachments`, `tasks`, `notifications` | Assigning/converting issues syncs with employee task list while keeping statuses separate. |
| **Notifications** (`/notifications/*`) | `notifications`, `announcements`, `device_tokens` | Announcements fan out into `notifications` and push via Firebase Admin SDK. |
| **Settings & Reports** (`/settings/office`, `/reports/*`) | `office_settings`, `users`, `tasks`, `attendance`, `issues` | Aggregates counts and date-filtered metrics across operational tables. |
| **Files** (`/files/{type}/{id}`) | `task_attachments`, `issue_attachments`, `attendance` | Serves local Multer uploads after checking ownership or `admin` role. |

---

## 6. Commands & Workflow

Run from `WorkSphere/backend/`:

```bash
# Development server (auto-runs pending migrations on start)
npm run dev

# Run SQL migrations manually
npm run migrate

# TypeScript build (also copies SQL migration files into dist/)
npm run build

# Start compiled server
npm start
```

To add a schema change later, create a new numbered file in `backend/src/db/migrations/` (e.g., `002_add_password_reset_tokens.sql`) and run `npm run migrate` (or restart the server).

> **Note:** Initial migration `001_initial_schema.sql` has been applied to `backend/data/worksphere.db`. All SQLite files (`*.db`) are ignored by `.gitignore`.
