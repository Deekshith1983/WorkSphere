# Mobile Notifications & Announcements Module

This document covers the **In-App Notifications**, **Live Announcement Details**, **Global Unread Badge**, and **FCM Push Notification Registration** in `mobile/`.

> **Scope Note:** Per product decision, there is **no** separate `NotificationDetails` screen — tapping the top-right bell opens `NotificationsScreen`, and only **announcements** have a dedicated `AnnouncementDetailsScreen`.

## 1. Backend APIs Connected

| Method | Endpoint | Usage |
|---|---|---|
| `GET` | `/api/v1/notifications` | Fetch notification list + authoritative `unread_count` |
| `GET` | `/api/v1/notifications/unread` | Sync unread badge count |
| `GET` | `/api/v1/notifications/:id` | Exposed on `notificationService` |
| `PATCH` | `/api/v1/notifications/:id/read` | Mark single notification read |
| `PATCH` | `/api/v1/notifications/read-all` | Mark all notifications read |
| `POST` | `/api/v1/notifications/device-token` | Register native FCM token (separate from `device_id`) |
| `DELETE` | `/api/v1/notifications/device-token` | Remove FCM token on logout |
| `GET` | `/api/v1/announcements/:id` | Fetch full announcement message for `AnnouncementDetailsScreen` |

## 2. Mobile Files Added / Updated

| File | Responsibility |
|---|---|
| `mobile/src/services/tokenStorage.ts` | Added `worksphere_fcm_token` SecureStore key (strictly separate from `worksphere_device_id`) |
| `mobile/src/services/notificationService.ts` | Added `getById`, `markAsRead`, `markAllAsRead`, `registerDeviceToken`, `removeDeviceToken` |
| `mobile/src/services/announcementService.ts` | Added `getById(id)` |
| `mobile/src/store/notificationStore.ts` | Zustand single source of truth for `items` and `unreadCount`; cleared on logout / 401 |
| `mobile/src/utils/notificationRouter.ts` | Safe tap routing by `type`, `related_id`, and `announcement_id` |
| `mobile/src/services/pushNotificationService.ts` | Requests permission, creates Android channel `worksphere_default`, fetches native FCM token via `expo-notifications`, registers/unregisters token; gracefully skips in Expo Go |
| `mobile/src/components/AppHeader.tsx` | Automatically reads live `unreadCount` from `useNotificationStore` |
| `mobile/src/features/notifications/screens/NotificationsScreen.tsx` | Live Unread / Earlier list, Mark all read, pull-to-refresh, loading/empty/error states, tap-to-read + smart navigation |
| `mobile/src/features/announcements/screens/AnnouncementDetailsScreen.tsx` | Live `GET /announcements/:id` detail view with pull-to-refresh |
| `mobile/src/navigation/RootNavigator.tsx` | Registers push notifications, foreground listener, background & terminated-state tap listeners on auth |
| `mobile/src/store/authStore.ts` | Unregisters FCM token & clears `useNotificationStore` on logout / 401 |

## 3. Native FCM Dev Build Prerequisite

`backend/firebase-service-account.json` is already in place. To receive real native Android FCM pushes on a physical device:
1. Download **`google-services.json`** from the same Firebase project into `mobile/google-services.json`.
2. Add your matching Android `package` name and `"googleServicesFile": "./google-services.json"` in `mobile/app.json`.
3. Run an **Expo development build** (`npx expo run:android` or EAS dev build) — Expo Go does not deliver native FCM tokens.

## 5. Strict Role-Based Notification Policy

Every notification is strictly targeted by `user_id` (employees never receive another employee's notifications):

| Recipient | Events Sent |
|---|---|
| **Employee** (strictly `notifyUser(employeeId)`) | `task_assigned` / `task_reassigned`, `task_rejection_approved` / `task_rejection_denied`, `issue_in_progress` (sent to original reporter when assignee accepts/starts converted issue-task), `issue_completed` (reporter), `task_changes_requested` / `task_approved` (assignee), `announcement` (targeted employee/s) |
| **Admin** (`notifyAdmins`) | `issue_reported`, `task_rejection_requested`, `task_submitted` |
| **Removed (Sent to Nobody)** | All attendance notifications (`attendance_checked_in`, `attendance_late`, `attendance_checked_out`), `task_started`, `task_progress_updated`, `issue_in_progress`/`issue_completed` to Admin |

## 4. Verification Results

1. **Mobile TypeScript (`cd mobile && npx tsc --noEmit`):** Passed with 0 errors.
2. **Backend E2E check** (temp employee/announcement/tokens cleaned up afterward): **7/7 PASSED**:
   - Register FCM token (`POST /notifications/device-token`)
   - Admin announcement creates in-app notification (`201`)
   - `GET /notifications` returns unread announcement (`unread_count >= 1`)
   - `PATCH /notifications/:id/read` decrements unread count to `0`
   - `PATCH /notifications/read-all` returns `200`
   - `GET /announcements/:id` returns full announcement
   - `DELETE /notifications/device-token` succeeds (`200`)
