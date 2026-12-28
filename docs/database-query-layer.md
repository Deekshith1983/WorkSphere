# Database Query Layer

## 1. Purpose & Architecture

WorkSphere uses a centralized **database query and repository layer** built on the single shared `better-sqlite3` connection (`backend/src/db/index.ts`). API routes and controllers never execute raw SQL directly.

### Layer Separation

```text
Routes       -> Define REST endpoints and attach middleware
Controllers  -> Parse HTTP requests and send JSON responses
Services     -> Implement business rules and coordinate workflows
Repositories -> Execute feature-specific database queries & transactions
DB Layer     -> Shared connection, prepared statement cache, helpers, transactions, errors
```

### Directory Structure

```text
backend/src/
├── db/
│   ├── index.ts                 # Shared singleton SQLite connection (reused everywhere)
│   ├── migrate.ts               # Versioned SQL migration runner
│   ├── migrations/
│   │   └── 001_initial_schema.sql
│   ├── errors.ts                # DatabaseError class + SQLite error mapping
│   ├── statements.ts            # Compiled prepared statement cache
│   ├── transaction.ts           # Atomic runInTransaction() wrapper
│   ├── queryHelpers.ts          # Generic reusable CRUD/filter helpers
│   └── types.ts                 # TypeScript row types for all 12 tables
└── repositories/
    ├── index.ts                 # Barrel export for all repositories
    ├── user.repository.ts
    ├── task.repository.ts
    ├── attendance.repository.ts
    ├── issue.repository.ts
    ├── notification.repository.ts
    ├── announcement.repository.ts
    ├── security.repository.ts
    └── settings.repository.ts
```

---

## 2. Reusable Database Operations (`src/db/queryHelpers.ts`)

All generic helpers validate table/column identifiers against `/^[a-z_][a-z0-9_]*$/i`, bind all dynamic values with parameterized placeholders (`?`), reuse compiled prepared statements via `getStatement()`, and map SQLite errors through `mapSqliteError()`.

| Function | Signature | Purpose |
|---|---|---|
| `insertRow` | `(table, data) => number` | Inserts a record and returns its auto-increment `id`. |
| `findOne<T>` | `(table, where, columns?) => T \| undefined` | Fetches a single matching record (supports `IS NULL`). |
| `findMany<T>` | `(table, { where, columns, orderBy, limit, offset }) => T[]` | Fetches multiple records with optional filters, sorting, and pagination. |
| `updateById` | `(table, id, data) => number` | Updates a record by `id` and returns affected row count. |
| `deleteById` | `(table, id) => number` | Deletes a record by `id` and returns affected row count. |
| `exists` | `(table, where) => boolean` | Returns whether at least one matching row exists. |

---

## 3. Prepared Statement Management (`src/db/statements.ts`)

- `getStatement(sql)` compiles each unique SQL string once on the shared `db` connection and stores it in an in-memory `Map<string, Statement>`.
- Subsequent executions reuse the compiled statement, improving performance and enforcing parameterized binding across the backend.
- `clearStatementCache()` and `getStatementCacheSize()` are provided for testing and diagnostics.

---

## 4. Repository Organization (`src/repositories/`)

| Repository | Tables Managed | Key Methods |
|---|---|---|
| `userRepository` | `users` | `create`, `findById`, `findByEmail`, `findByEmployeeCode`, `findAll`, `updateById`, `deleteById`, `existsByEmail` |
| `taskRepository` | `tasks`, `task_updates`, `task_attachments` | `create`, `createWithInitialUpdate`, `reassignWithUpdate`, `findById`, `findAll`, `updateById`, `deleteById`, `exists`, `addUpdate`, `findUpdates`, `addAttachment`, `findAttachments` |
| `attendanceRepository` | `attendance` | `create`, `findById`, `findByUserAndDate`, `findByUser`, `findAll`, `updateById`, `deleteById`, `existsForUserAndDate` |
| `issueRepository` | `issues`, `issue_attachments`, `tasks`, `task_updates` | `create`, `assignWithStatus`, `approveTaskAndResolveIssue`, `findById`, `findAll`, `updateById`, `deleteById`, `exists`, `addAttachment`, `findAttachments` |
| `notificationRepository` | `notifications`, `device_tokens` | `create`, `findById`, `findByUser`, `markAsRead`, `deleteById`, `saveDeviceToken`, `findDeviceTokensByUser`, `deleteDeviceToken`, `deleteAllDeviceTokensForUser` |
| `announcementRepository` | `announcements` | `create`, `findById`, `findAll`, `deleteById` |
| `securityRepository` | `revoked_tokens` | `revokeToken`, `isTokenRevoked` |
| `settingsRepository` | `office_settings` | `getOfficeSettings`, `upsertOfficeSettings` |

---

## 5. Transaction Management (`src/db/transaction.ts`)

`runInTransaction<T>(fn: () => T): T` wraps `better-sqlite3`'s synchronous `db.transaction(fn)()`. If any operation throws, SQLite rolls back the entire transaction atomically.

**Implemented transactional workflows:**
- `taskRepository.createWithInitialUpdate(...)` — inserts the task and its initial `task_updates` entry atomically.
- `taskRepository.reassignWithUpdate(...)` — reassigns `tasks.assigned_to`, resets status to `'assigned'`, and logs a `task_updates` entry (throws `RECORD_NOT_FOUND` if the task doesn't exist).
- `issueRepository.assignWithStatus(...)` — assigns an issue and sets its status to `'assigned'`.
- `issueRepository.approveTaskAndResolveIssue(...)` — marks the task `'approved'`, records the approval in `task_updates`, and sets the linked issue `'resolved'` atomically.

---

## 6. Database Error Handling (`src/db/errors.ts`)

Raw SQLite errors are never exposed to API clients. `mapSqliteError(error)` converts them into typed `DatabaseError` instances handled by the centralized Express error middleware in `backend/src/app.ts`:

| SQLite Error | `DatabaseError.code` | HTTP Status | Client Message |
|---|---|---:|---|
| `SQLITE_CONSTRAINT_UNIQUE` / `PRIMARYKEY` | `UNIQUE_CONSTRAINT` | `409` | A record with the same unique value already exists. |
| `SQLITE_CONSTRAINT_FOREIGNKEY` | `FOREIGN_KEY_CONSTRAINT` | `409` | Referenced record does not exist or is still in use. |
| `SQLITE_CONSTRAINT_NOTNULL` | `NOT_NULL_CONSTRAINT` | `400` | A required database field is missing. |
| `SQLITE_CONSTRAINT_CHECK` | `CHECK_CONSTRAINT` | `400` | A provided value violates database validation rules. |
| `SQLITE_CONSTRAINT` | `CONSTRAINT_VIOLATION` | `400` | The database operation violated a constraint. |
| Missing target entity (`recordNotFoundError`) | `RECORD_NOT_FOUND` | `404` | `<Entity> not found.` |
| Empty insert/update or invalid identifier | `INVALID_OPERATION` | `400` | Descriptive validation error |
| `SQLITE_BUSY` / `SQLITE_LOCKED` | `DATABASE_BUSY` | `503` | Database is temporarily busy. Please try again. |
| Any other SQLite/unexpected DB error | `DATABASE_ERROR` | `500` | A database error occurred. |

---

## 7. Verification Results

Verified via automated runtime checks against `backend/data/worksphere.db` after `npm run build`:

| Test | Result |
|---|---|
| `userRepository` CRUD + `existsByEmail` + `findByEmployeeCode` | PASS |
| Duplicate email mapped to `DatabaseError` (`409 UNIQUE_CONSTRAINT`) | PASS |
| `settingsRepository` insert & update (`upsertOfficeSettings`) | PASS |
| `issueRepository` + `taskRepository` transactional create, assign, reassign, approve & resolve | PASS |
| Transaction rollback on FK violation (`409 FOREIGN_KEY_CONSTRAINT`, count unchanged) | PASS |
| Missing record throws `404 RECORD_NOT_FOUND` | PASS |
| `attendanceRepository`, `announcementRepository`, `notificationRepository`, `securityRepository` | PASS |
| Prepared statement cache reused (`36` compiled statements cached) | PASS |
| Cleanup + `PRAGMA integrity_check` (`ok`) + `PRAGMA foreign_key_check` (`[]`) | PASS |

All test records were removed and all 12 tables returned to `0` rows.

---

## 8. Guidelines for Future Modules

1. **Services** call repositories (`import { taskRepository } from "../repositories"`) — never `db.prepare(...)` directly.
2. Wrap multi-table mutations in `runInTransaction(...)`.
3. Add new module-specific queries to the matching file in `src/repositories/` using `queryHelpers` or `getStatement`.
4. Let `DatabaseError` bubble up to the centralized Express error handler in `src/app.ts` so HTTP responses stay consistent.

## Related Documents

- [Database Schema & Migrations](./database.md)
- [Database Verification Report](./database-verification.md)
