# Database Verification Report

**Date:** 2026-12-28  
**Backend Stack:** Node.js (`v22.22.1`), Express.js, TypeScript, SQLite (`better-sqlite3`)  
**Schema Changes Made:** None (verified existing database as-is)

---

## 1. Database Connection Verification

| Check | Result |
|---|---|
| `DATABASE_PATH` (from `.env`) | `data/worksphere.db` |
| Resolved file path | `/home/user/Project/WorkSphere/backend/data/worksphere.db` |
| Database file exists | `true` |
| `db.open` | `true` |
| Singleton reused across imports | `true` (`import { db } from "./db"` returns same instance) |
| `PRAGMA foreign_keys` | `1` (enabled) |
| `PRAGMA journal_mode` | `wal` |
| `PRAGMA busy_timeout` | `5000` ms |
| Health endpoint (`GET /api/v1/health`) | `200 {"status":"ok","service":"worksphere-backend","database":"connected"}` |

**Failure handling:**
- `backend/src/db/index.ts` ensures the parent directory exists before opening SQLite.
- `backend/src/app.ts` wraps DB health checks in `try/catch` and delegates errors to the centralized Express error handler (`500 INTERNAL_ERROR`).
- `backend/src/server.ts` closes the SQLite handle cleanly on `SIGINT` and `SIGTERM`.

---

## 2. All 12 Existing Tables Verified

All 12 expected application tables are present with **0 missing** and **0 extra** tables (excluding SQLite internal `sqlite_sequence` and `schema_migrations`).

| # | Table | Columns | FKs | Unique Indexes | Column Definitions |
|---|---|---:|---:|---:|---|
| 1 | `users` | 10 | 0 | 2 | `id` (INTEGER PK), `employee_code` (VARCHAR(30) UNIQUE), `name` (VARCHAR(120) NN), `email` (VARCHAR(150) NN UNIQUE), `phone` (VARCHAR(20)), `password_hash` (VARCHAR(255) NN), `role` (VARCHAR(20) NN), `designation` (VARCHAR(100)), `device_id` (VARCHAR(255)), `is_active` (BOOLEAN NN) |
| 2 | `tasks` | 13 | 3 | 0 | `id` (INTEGER PK), `title` (VARCHAR(200) NN), `description` (TEXT), `assigned_to` (INTEGER), `created_by` (INTEGER NN), `priority` (VARCHAR(20) NN), `start_date` (DATE NN), `due_at` (DATETIME NN), `status` (VARCHAR(30) NN), `latitude` (REAL), `longitude` (REAL), `radius_m` (INTEGER), `issue_id` (INTEGER) |
| 3 | `task_updates` | 6 | 2 | 0 | `id` (INTEGER PK), `task_id` (INTEGER NN), `user_id` (INTEGER NN), `status` (VARCHAR(30) NN), `note` (TEXT), `created_at` (DATETIME NN) |
| 4 | `task_attachments` | 4 | 1 | 0 | `id` (INTEGER PK), `task_id` (INTEGER NN), `file_path` (VARCHAR(500) NN), `uploaded_at` (DATETIME NN) |
| 5 | `attendance` | 12 | 1 | 1 | `id` (INTEGER PK), `user_id` (INTEGER NN), `date` (DATE NN), `is_late` (BOOLEAN NN), `check_in_time` (DATETIME), `check_in_latitude` (REAL), `check_in_longitude` (REAL), `check_in_selfie_path` (VARCHAR(500)), `check_out_time` (DATETIME), `check_out_latitude` (REAL), `check_out_longitude` (REAL), `check_out_selfie_path` (VARCHAR(500)) |
| 6 | `issues` | 10 | 2 | 0 | `id` (INTEGER PK), `reported_by` (INTEGER NN), `assigned_to` (INTEGER), `title` (VARCHAR(200) NN), `description` (TEXT), `latitude` (REAL), `longitude` (REAL), `status` (VARCHAR(30) NN), `due_at` (DATETIME), `created_at` (DATETIME NN) |
| 7 | `issue_attachments` | 4 | 1 | 0 | `id` (INTEGER PK), `issue_id` (INTEGER NN), `file_path` (VARCHAR(500) NN), `uploaded_at` (DATETIME NN) |
| 8 | `notifications` | 9 | 2 | 0 | `id` (INTEGER PK), `user_id` (INTEGER NN), `announcement_id` (INTEGER), `type` (VARCHAR(50) NN), `title` (VARCHAR(200) NN), `body` (TEXT NN), `related_id` (INTEGER), `is_read` (BOOLEAN NN), `created_at` (DATETIME NN) |
| 9 | `announcements` | 7 | 1 | 0 | `id` (INTEGER PK), `sent_by` (INTEGER NN), `target_type` (VARCHAR(20) NN), `target_id` (INTEGER), `title` (VARCHAR(200) NN), `body` (TEXT NN), `created_at` (DATETIME NN) |
| 10 | `device_tokens` | 3 | 1 | 1 | `id` (INTEGER PK), `user_id` (INTEGER NN), `fcm_token` (VARCHAR(500) NN UNIQUE) |
| 11 | `revoked_tokens` | 3 | 0 | 1 | `id` (INTEGER PK), `jti` (VARCHAR(255) NN UNIQUE), `revoked_at` (DATETIME NN) |
| 12 | `office_settings` | 5 | 0 | 0 | `id` (INTEGER PK), `latitude` (REAL NN), `longitude` (REAL NN), `radius_m` (INTEGER NN), `start_time` (TIME NN) |

*(PK = Primary Key, NN = NOT NULL)*

---

## 3. Foreign-Key Relationships

| Table | Column | References | On Delete |
|---|---|---|---|
| `tasks` | `assigned_to` | `users.id` | `NO ACTION` |
| `tasks` | `created_by` | `users.id` | `NO ACTION` |
| `tasks` | `issue_id` | `issues.id` | `NO ACTION` |
| `task_updates` | `task_id` | `tasks.id` | `CASCADE` |
| `task_updates` | `user_id` | `users.id` | `NO ACTION` |
| `task_attachments` | `task_id` | `tasks.id` | `CASCADE` |
| `attendance` | `user_id` | `users.id` | `NO ACTION` |
| `issues` | `reported_by` | `users.id` | `NO ACTION` |
| `issues` | `assigned_to` | `users.id` | `NO ACTION` |
| `issue_attachments` | `issue_id` | `issues.id` | `CASCADE` |
| `notifications` | `user_id` | `users.id` | `NO ACTION` |
| `notifications` | `announcement_id` | `announcements.id` | `NO ACTION` |
| `announcements` | `sent_by` | `users.id` | `NO ACTION` |
| `device_tokens` | `user_id` | `users.id` | `CASCADE` |

---

## 4. Constraint Verification Results

| Test | Expected | Actual | Status |
|---|---|---|---|
| Nullable fields on Admin (`employee_code`, `phone`, `designation`, `device_id`) | Allowed | Inserted cleanly | PASS |
| `users.role` CHECK (tested `'manager'`) | Rejected | `SQLITE_CONSTRAINT_CHECK` | PASS |
| `tasks.priority` CHECK (tested `'Urgent'`) | Rejected | `SQLITE_CONSTRAINT_CHECK` | PASS |
| `tasks.status` CHECK (tested `'overdue'`) | Rejected | `SQLITE_CONSTRAINT_CHECK` | PASS |
| `issues.status` CHECK (tested `'pending'`) | Rejected | `SQLITE_CONSTRAINT_CHECK` | PASS |
| `announcements.target_type` CHECK (tested `'group'`) | Rejected | `SQLITE_CONSTRAINT_CHECK` | PASS |
| `users.email` NOT NULL | Rejected | `SQLITE_CONSTRAINT_NOTNULL` | PASS |
| `tasks.title` NOT NULL | Rejected | `SQLITE_CONSTRAINT_NOTNULL` | PASS |
| `users.email` UNIQUE | Rejected | `SQLITE_CONSTRAINT_UNIQUE` | PASS |
| `users.employee_code` UNIQUE | Rejected | `SQLITE_CONSTRAINT_UNIQUE` | PASS |
| `attendance` UNIQUE(`user_id`, `date`) | Rejected | `SQLITE_CONSTRAINT_UNIQUE` | PASS |
| `device_tokens.fcm_token` UNIQUE | Rejected | `SQLITE_CONSTRAINT_UNIQUE` | PASS |
| `revoked_tokens.jti` UNIQUE | Rejected | `SQLITE_CONSTRAINT_UNIQUE` | PASS |
| `tasks.assigned_to` FK (invalid user ID `999999`) | Rejected | `SQLITE_CONSTRAINT_FOREIGNKEY` | PASS |
| `task_updates.task_id` FK (invalid task ID `999999`) | Rejected | `SQLITE_CONSTRAINT_FOREIGNKEY` | PASS |

---

## 5. CRUD Operations Testing

| Operation | Action | Result | Status |
|---|---|---|---|
| **Create** | Inserted `users`, `issues`, `issue_attachments`, `attendance`, `device_tokens`, `revoked_tokens`, `office_settings` | All succeeded with expected auto-increment IDs | PASS |
| **Read** | Retrieved inserted `issues` record by `id` | Returned `{ id: 1, title: 'Leak', status: 'reported' }` | PASS |
| **Update** | Updated `issues.status` from `'reported'` → `'assigned'` | Read-back confirmed `'assigned'` | PASS |
| **Delete + Cascade** | Deleted `issues` row with an attached `issue_attachments` row | `changes === 1`, remaining attachments = `0` | PASS |

---

## 6. Prepared Statements & SQL Injection Testing

| Test | Input / Pattern | Result | Status |
|---|---|---|---|
| Positional parameter statement reuse (`?`) | Reused `findByEmail` for admin and employee emails | Returned `admin` and `employee` roles correctly | PASS |
| SQL injection attempt | Passed `' OR '1'='1' --` as parameter to `findByEmail` | Treated strictly as literal string; returned `undefined` | PASS |
| Named parameter statement (`@param`) | Inserted into `office_settings` using `{ lat, lng, radius, start }` | Inserted and read back with `radius_m: 100` | PASS |

---

## 7. Transaction Testing

Tested atomic task creation + initial `task_updates` history record using `db.transaction(...)`:

| Scenario | Behavior | Result | Status |
|---|---|---|---|
| **Commit** | Valid task + valid `task_updates` insert | Both rows persisted (`task_updates` count = `1`) | PASS |
| **Rollback** | Valid task insert followed by `task_updates` FK violation (`user_id = 999999`) | Threw `SQLITE_CONSTRAINT_FOREIGNKEY`; task count remained unchanged (`1` → `1`) | PASS |

---

## 8. Database Integrity Results

| Check | Result |
|---|---|
| `PRAGMA integrity_check` | `ok` |
| `PRAGMA foreign_key_check` | `[]` (0 broken references) |
| Test data cleanup | All temporary rows removed; row counts restored to initial state (`0` rows in all 12 tables) |

---

## 9. Related Documents

- [Database Schema & Migrations](./database.md) — full schema design, ER diagram, and migration workflow.
