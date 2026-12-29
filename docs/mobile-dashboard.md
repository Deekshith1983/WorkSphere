# Mobile Employee Dashboard (Home Screen)

This document covers the implementation, API integration, data flow, and modular structure of the **WorkSphere Employee Dashboard** (`mobile/src/features/home/`).

## 1. Purpose and Backend Strategy

The Dashboard is the first screen shown after login (and any required first-login password change). It gives employees a single scrollable overview of their daily attendance, assigned work, deadlines, pending actions, announcements, and notifications.

### Backend Endpoint Inspection
- `GET /api/v1/dashboard/*` endpoints are **Admin-only** (`authorizeRoles("admin")`).
- Therefore, the Employee Dashboard aggregates existing employee endpoints in parallel using `Promise.allSettled` (no duplicate backend endpoints were created):

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/auth/me` (via `useAuthStore`) | Employee name, initials, designation, profile photo URL |
| `GET` | `/api/v1/attendance/today` | Daily attendance status (`Present`, `Incomplete`, `Absent`, `Upcoming`), check-in/out times, late flag, allowed sites |
| `GET` | `/api/v1/tasks/my-tasks?page=1&limit=100` | Unified list of assigned tasks and direct non-converted issues with backend `is_overdue` flag |
| `GET` | `/api/v1/notifications?page=1&limit=3` | Recent notifications **and** total `unread_count` in one request |
| `GET` | `/api/v1/announcements/my-announcements?page=1&limit=3` | Latest announcements targeted to all or this employee |

## 2. Modular File Structure

| File | Responsibility |
|---|---|
| `mobile/src/services/attendanceService.ts` | `getToday()` API method + attendance response types |
| `mobile/src/services/taskService.ts` | `getMyTasks()` API method + task/issue item types |
| `mobile/src/services/notificationService.ts` | `list()` & `listUnread()` API methods |
| `mobile/src/services/announcementService.ts` | `getMyAnnouncements()` API method |
| `mobile/src/utils/dateUtils.ts` | Local-time greeting, header date, 12-hour time, due label, and relative timestamp helpers |
| `mobile/src/features/home/types/dashboard.types.ts` | `SectionState<T>`, `TaskCounts`, `PendingActivity` |
| `mobile/src/features/home/hooks/useDashboardData.ts` | Parallel data fetching, independent per-section loading/error/retry, focus refresh (15s throttle), derived counts & pending activities |
| `mobile/src/features/home/components/DashboardHeader.tsx` | Tappable avatar (photo or initials), local greeting, name, designation, and `NotificationBellButton` with live unread count |
| `mobile/src/features/home/components/AttendanceHeroCard.tsx` | Signature dark ink hero card (`style-referance/home/screen.png`), attendance status pill, check-in/out times, late indicator, highlighted task/site, contextual `Check in` / `Check out` / `Continue task` CTA |
| `mobile/src/features/home/components/TaskOverviewCard.tsx` | Sentence-style summary + tappable counts (`Assigned`, `Accepted`, `In progress`, `Submitted`, `Overdue`) routing to `MyTasks` with filter params |
| `mobile/src/features/home/components/QuickActionsRow.tsx` | Horizontal shortcuts: `My Tasks`, `Check In / Out`, `Report Issue`, `My Issues`, `History` |
| `mobile/src/features/home/components/PendingActivitiesSection.tsx` | Concise next-action highlights (pending check-in/out, waiting acceptance, overdue, in-progress, assigned issues) |
| `mobile/src/features/home/components/UpcomingDeadlinesSection.tsx` | Nearest 3 open tasks/issues sorted by `due_at` (excludes submitted, approved, completed, resolved, closed) |
| `mobile/src/features/home/components/RecentUpdatesSection.tsx` | Recent announcements (opens `AnnouncementDetails`) and recent notifications (opens `Notifications` or linked announcement) |
| `mobile/src/features/home/screens/DashboardScreen.tsx` | Screen orchestrator with pull-to-refresh (`RefreshControl`) |

## 3. Business Rules Enforced

- **Attendance status & late flag:** Read strictly from the backend (`GET /attendance/today`); mobile never computes attendance eligibility or status locally.
- **Task overdue accuracy:** Relies on backend `is_overdue` and excludes `submitted` and `approved` tasks so work awaiting Admin review is never counted as overdue.
- **Navigation filters:** `TasksStackParamList["MyTasks"]` now accepts optional `{ statusFilter?: string; overdueOnly?: boolean }` so tapping any task overview pill passes the exact filter to `MyTasks`.
- **Resilient partial loading:** Each section owns its own `{ data, loading, error }` state and `Retry` button; a failure in one API does not block the rest of the dashboard.
- **Performance:** Uses `useFocusEffect` with a 15-second staleness window so rapid tab switches don't spam the backend, while pull-to-refresh always forces a full reload. Notification `unread_count` is read directly from `GET /notifications?page=1&limit=3` to avoid an extra `/notifications/unread` call.

## 4. Connected Database Tables (via Backend APIs)

No direct DB access occurs on mobile. Through the backend APIs above, the Dashboard reflects live data from `users`, `tasks`, `issues`, `attendance`, `office_settings`, `notifications`, and `announcements`. See `docs/database.md` for full schemas and constraints.

## 5. Verification Results

1. **Mobile TypeScript check (`cd mobile && npx tsc --noEmit`):** Passed with 0 errors (after changing `variant="h3"` to `variant="h2"` / `"title"` to match `TypographyVariant`).
2. **Backend API payload check** (ephemeral `127.0.0.1` server against `backend/dist/app.js`, temporary employee cleaned up afterward):
   - `GET /api/v1/attendance/today` → `200`, keys: `['date', 'attendance_required', 'status', 'record', 'allowed_sites']`
   - `GET /api/v1/tasks/my-tasks?page=1&limit=100` → `200`, keys: `['items', 'pagination']`
   - `GET /api/v1/notifications?page=1&limit=3` → `200`, keys: `['items', 'unread_count', 'pagination']`
   - `GET /api/v1/announcements/my-announcements?page=1&limit=3` → `200`, keys: `['items', 'pagination']`
