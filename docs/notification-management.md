# Notification Management

## 1. Firebase Admin SDK Configuration

Push notifications use **Firebase Cloud Messaging (FCM)** via **`firebase-admin`** on the backend only (`backend/src/config/firebase.ts`). Credentials are never exposed to the web or mobile apps.

Configure either of these environment variables in `backend/.env`:
- `FIREBASE_SERVICE_ACCOUNT_PATH` — path to the Firebase service-account JSON file.
- `FIREBASE_SERVICE_ACCOUNT_JSON` — inline JSON string of the service-account credentials.

**Graceful degradation:** If neither credential is configured (or initialization fails), `getFirebaseMessaging()` returns `null`. All in-app SQLite notifications continue to be saved and served normally while push delivery is safely skipped (`pushAttempted: false`).

---

## 2. FCM Token Registration

The FCM token stored in `device_tokens` is **separate** from the employee's `users.device_id` used for device binding.

1. Employee logs into the mobile app.
2. App obtains its FCM token and sends it to `POST /api/v1/notifications/device-token`.
3. `notificationRepository.upsertDeviceToken()` ensures:
   - Duplicate tokens for the same user do **not** create duplicate rows.
   - If the same token is registered under a different user (e.g., reassigned device), `user_id` is updated to the authenticated user.

---

## 3. Device-Token Management

- `POST /api/v1/notifications/device-token` — register or refresh the authenticated user's FCM token.
- `DELETE /api/v1/notifications/device-token` — remove the token **only if owned by the authenticated user**.
- **Admin device reset** (`POST /api/v1/employees/:id/reset-device`) clears all stored `device_tokens` for that employee.
- **Invalid/expired tokens:** When FCM returns `messaging/registration-token-not-registered` or `messaging/invalid-registration-token`, the backend automatically deletes those stale tokens from `device_tokens`.

---

## 4. Notification Service Architecture

`backend/src/services/notification.service.ts` is the single centralized notification gateway. Business modules call it instead of invoking Firebase directly:

| Method | Purpose |
|---|---|
| `notifyUser(userId, payload)` | Saves in-app notification + sends best-effort push to user's FCM tokens |
| `notifyUsers(userIds, payload)` | Deduplicates recipients, inserts in-app rows atomically, sends multicast FCM push |
| `notifyAdmins(payload)` | Notifies all active `admin` accounts |
| `notifyAllActiveEmployees(payload)` | Notifies all active `employee` accounts |
| `notifyAnnouncement(announcementId)` | Idempotent fan-out for `'all'` or `'individual'` announcements |
| `dispatchSafely(promise)` | Fire-and-forget wrapper ensuring notification failures never fail committed business writes |

### Related Files

- `backend/src/config/firebase.ts`
- `backend/src/repositories/notification.repository.ts`
- `backend/src/validators/notification.validator.ts`
- `backend/src/services/notification.service.ts`
- `backend/src/controllers/notification.controller.ts`
- `backend/src/routes/notification.routes.ts`
- `backend/src/services/task.service.ts` (integrated task triggers)

---

## 5. Task Notification Triggers (Integrated)

All task notifications are dispatched **strictly after** the corresponding SQLite write/transaction commits:

| Task Event | Notification Type | Recipient |
|---|---|---|
| New task assigned | `task_assigned` | Assigned employee |
| Task reassigned | `task_reassigned` | Newly assigned employee |
| Rejection request submitted | `task_rejection_requested` | Admin(s) |
| Rejection request approved | `task_rejection_approved` | Requesting employee |
| Rejection request denied | `task_rejection_denied` | Requesting employee |
| Employee starts task | `task_started` | Admin(s) |
| Employee adds progress update | `task_progress_updated` | Admin(s) |
| Employee submits work | `task_submitted` | Admin(s) |
| Admin requests changes | `task_changes_requested` | Assigned employee |
| Admin approves task | `task_approved` | Assigned employee |

*(Approaching-deadline and overdue alerts will be triggered by scheduled jobs calling `notificationService`.)*

---

## 6. Issue Notification Triggers (Planned Integration)

When the Issue Management module is implemented, it will call `notificationService` for issue reported, assigned, deadline set, started, progress updated, and resolved events—keeping internal assignment rejection discussions hidden from the original reporter.

---

## 7. Announcement Notification Workflow

`notificationService.notifyAnnouncement(announcementId)`:
1. Loads the announcement from `announcements`.
2. Targets either all active employees (`target_type = 'all'`) or `target_id` (`target_type = 'individual'`).
3. Checks `notificationRepository.existsForAnnouncement(userId, announcementId)` inside the transaction so repeated calls never create duplicate notifications.
4. Sends FCM multicast push (best-effort) after in-app rows are saved.

*(Announcement CRUD endpoints belong to the Announcement module.)*

---

## 8. In-App Notification Management

Uses the existing `notifications` table (`id`, `user_id`, `announcement_id`, `type`, `title`, `body`, `related_id`, `is_read`, `created_at`). No schema changes were made.

- Users can access **only their own** notifications (`403 FORBIDDEN` on cross-user access).
- Supports listing all, listing unread, filtering by `type`, pagination (`page`, `limit`), returning `unread_count`, viewing a single notification, marking one as read, and marking all as read.

---

## 9. API Endpoints (`/api/v1/notifications`)

All endpoints require `authenticate`. Static routes (`/unread`, `/read-all`) are registered before `/:id`.

| Method & Path | Purpose |
|---|---|
| `POST /api/v1/notifications/device-token` | Register or update authenticated user's FCM token |
| `DELETE /api/v1/notifications/device-token` | Remove authenticated user's FCM token |
| `GET /api/v1/notifications` | List own notifications (supports `type`, `page`, `limit`) |
| `GET /api/v1/notifications/unread` | List own unread notifications (supports `type`, `page`, `limit`) |
| `PATCH /api/v1/notifications/read-all` | Mark all own unread notifications as read |
| `GET /api/v1/notifications/:id` | Retrieve single notification details (owner only) |
| `PATCH /api/v1/notifications/:id/read` | Mark single notification as read (owner only) |

---

## 10. Error Handling & Reliability

- **Decoupled persistence & push:** In-app notifications are committed inside SQLite transactions *before* attempting FCM delivery. Push errors never roll back or delete saved in-app notifications.
- **Automatic cleanup:** Unregistered/invalid FCM tokens returned by Firebase are removed automatically.
- **Non-blocking triggers:** Internal callers use `dispatchSafely()` so a notification failure never breaks task/issue/announcement operations.

---

## 11. Testing Results

Tested end-to-end against the live Express app and SQLite database using the real Admin account (left untouched; all temporary employees, tasks, notifications, announcements, tokens, and test JWTs cleaned up):

| Test Scenario | Result |
|---|---|
| Firebase graceful initialization without credentials | PASS (`pushAttempted: false`, no crash) |
| FCM token registration, duplicate prevention, user reassignment | PASS (`200`) |
| Scoped token deletion (user cannot delete another user's token) | PASS (`removed: false` / `removed: true`) |
| Task lifecycle notifications (`assigned`, `reassigned`, `rejection_requested`, `rejection_denied`, `started`, `progress_updated`, `submitted`, `changes_requested`, `approved`) | PASS (all recipients verified) |
| List, `?type=` filter, `unread`, `read`, `read-all`, `unread_count` | PASS (`200`) |
| Cross-user notification read/modify blocked | PASS (`403`) |
| Announcement fan-out (`all` & `individual`) + duplicate prevention on repeat call | PASS |

> **Note:** Live FCM push delivery to a physical device was not tested in this run because Firebase service-account credentials are not yet configured in `backend/.env`.

## Related Documents

- [Database Schema & Migrations](./database.md)
- [Task Management](./task-management.md)
- [Employee Management](./employee-management.md)
- [Authentication & Authorization](./authentication-authorization.md)
