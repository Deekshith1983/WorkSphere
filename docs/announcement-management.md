# Announcement Management

## 1. Announcement Management Overview

The Announcement Management module enables the **Admin** (web console) to publish organizational announcements and distribute them to employees (mobile app) via **in-app SQLite notifications** and **Firebase Cloud Messaging (FCM)**. No schema changes or draft-status fields were added; announcements are published upon creation using the existing `announcements` table.

### Related Files

| File | Responsibility |
|---|---|
| `backend/src/repositories/announcement.repository.ts` | Filtered Admin listing, recipient-scoped employee listing (`findForEmployee`), CRUD |
| `backend/src/validators/announcement.validator.ts` | Zod schemas for title, body, `target_type`, `target_id`, filters, pagination |
| `backend/src/services/announcement.service.ts` | Target validation, persistence before push, resilient notification fan-out, recipient checks |
| `backend/src/controllers/announcement.controller.ts` | HTTP controllers using `asyncHandler` and `sendSuccess` |
| `backend/src/routes/announcement.routes.ts` | Registers `/api/v1/announcements/*` |

---

## 2. Announcement Creation Workflow

1. Admin submits `title`, `body`, `target_type`, and optional `target_id` to `POST /api/v1/announcements`.
2. Zod validates required fields and target consistency.
3. For `'individual'` announcements, the backend verifies the target user exists as an `'employee'` and is active (`is_active = 1`).
4. The announcement is persisted in `announcements` with `sent_by = req.user.id`.
5. `notificationService.notifyAnnouncement(id)` creates in-app `notifications` rows and attempts FCM push delivery inside a `try/catch` so push errors never lose the saved announcement.

---

## 3. Target Audience Types

| `target_type` | `target_id` | Intended Recipients |
|---|---|---|
| `all` | `NULL` (must not be supplied) | All active employees (`role = 'employee' AND is_active = 1`) |
| `individual` | Required employee `users.id` | Only that specific active employee |

Inactive employees do not receive new announcements.

---

## 4. Publishing Process

Persistence and notification delivery are separated:
1. Validate request & target employee.
2. Insert row into `announcements` (`SQLite`).
3. Create deduplicated `notifications` rows inside a transaction.
4. Send best-effort FCM multicast push to recipients' registered `device_tokens`.
5. Return `201` with `{ announcement, notifications_created, push_attempted, push_sent, push_failed }`.

---

## 5. Announcement Retrieval

Employees call `GET /api/v1/announcements/my-announcements` (sorted newest first, paginated). Returns only announcements where:
```sql
target_type = 'all' OR (target_type = 'individual' AND target_id = ?)
```
Individual details via `GET /api/v1/announcements/:id` return `403 FORBIDDEN` if an employee requests an `'individual'` announcement belonging to someone else.

---

## 6. Admin Management Functionality

Admin calls `GET /api/v1/announcements` with:
- `search` — `LIKE` match on `title`
- `target_type` — `'all'` or `'individual'`
- `from_date`, `to_date` — `YYYY-MM-DD` date filters
- `page`, `limit` — pagination (sorted newest first)

Individual announcements include `target_employee_name` for display.

---

## 7. FCM & In-App Notification Integration

Reuses `notificationService.notifyAnnouncement(announcementId)`:
- Stores `type = 'announcement'`, `announcement_id = announcement.id`, and `related_id = announcement.id` on each `notifications` row.
- FCM `data` payload includes `type`, `related_id`, and `announcement_id` so tapping a push notification can open the corresponding announcement details screen.
- Uses `notificationRepository.existsForAnnouncement(userId, announcementId)` to prevent duplicate notifications.

---

## 8. API Endpoints (`/api/v1/announcements`)

All routes require `authenticate`. `/my-announcements` is registered before `/:id`.

| Method & Path | Role | Purpose |
|---|---|---|
| `POST /api/v1/announcements` | `admin` | Create and publish an announcement |
| `GET /api/v1/announcements` | `admin` | Search, filter, and list published announcements |
| `GET /api/v1/announcements/my-announcements` | `employee` | List announcements targeted to all or this employee |
| `GET /api/v1/announcements/:id` | `admin` or intended recipient | Retrieve announcement details |

---

## 9. Database Relationships

Uses existing tables with no schema changes:
- **`announcements`**: `sent_by` FK → `users.id`. Uses `target_type` (`CHECK IN ('all', 'individual')`) and nullable `target_id`.
- **`notifications`**: `announcement_id` FK → `announcements.id`, `user_id` FK → `users.id`.

---

## 10. Validation & Authorization Rules

- `title`: trimmed string, `2–200` chars.
- `body`: trimmed string, `2–5000` chars.
- `target_type`: `'all'` or `'individual'`.
- `target_id`: required when `'individual'`, forbidden when `'all'`; must reference an active `employee`.
- Publishing and Admin history listing require `authorizeRoles('admin')`.
- Employees can only read broadcasts or announcements targeted to their own `id`.

---

## 11. Testing Results

Tested end-to-end against the live Express app and SQLite DB using the real Admin account (left untouched; all temporary employees, announcements, notifications, and test tokens cleaned up):

| Test Scenario | Result |
|---|---|
| Missing title/body, missing `target_id`, `target_id` with `all`, inactive target employee | PASS (`400`) |
| Employee blocked from publishing & Admin list | PASS (`403`) |
| Broadcast (`all`) creates notifications for active employees only (inactive excluded) | PASS (`201`) |
| Individual announcement creates exactly 1 notification for target employee | PASS (`201`) |
| Employee `my-announcements` & strict recipient check (`403` for non-target) | PASS |
| Admin search by title & `target_type` filter | PASS (`200`) |
| Notification `announcement_id` relationship verified via `GET /api/v1/notifications?type=announcement` | PASS (`200`) |

## Related Documents

- [Database Schema & Migrations](./database.md)
- [Notification Management](./notification-management.md)
- [Employee Management](./employee-management.md)
- [Authentication & Authorization](./authentication-authorization.md)
