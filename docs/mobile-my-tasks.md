# Mobile My Tasks and Task Details

This document covers the employee **My Tasks** list and read-only **Task Details** screens (`mobile/src/features/tasks/`). Task actions (accept, reject, progress updates, attachments upload, submission) will be implemented in the next steps.

## 1. Purpose and Scope

- **My Tasks (`MyTasksScreen.tsx`):** Displays all tasks (and directly assigned non-converted issues) assigned to the authenticated employee, with live status filter chips (`All`, `Assigned`, `Accepted`, `In Progress`, `Submitted`, `Approved`, `Overdue`), grouped sections (`Overdue`, `Today`, `Later`, `Completed`) in `All` view, pull-to-refresh, and a `zIndex` loading overlay.
- **Task Details (`TaskDetailsScreen.tsx`):** Displays full instructions, priority, derived overdue/status badge, schedule (`start_date`, `due_at`, rejection status), optional location preview with reverse geocoding and **Open in Maps** action, authenticated attachments gallery, and chronological history timeline distinguishing employee updates from Manager/Admin actions.

## 2. Backend API Integration

| Method | Endpoint | Usage |
|---|---|---|
| `GET` | `/api/v1/tasks/my-tasks?page=1&limit=100` | Fetches the employee's unified task & direct-issue list |
| `GET` | `/api/v1/tasks/:id` | Fetches full task details including `updates` and `attachments` |
| `GET` | `/api/v1/tasks/:id/updates` | Exposed on `taskService.getTaskUpdates(taskId)` for standalone history refreshes |
| `GET` | `/api/v1/files/task/:attachmentId` | Serves task proof photos with Bearer JWT header |

### Schema Fields Confirmed from Backend
- `tasks` table stores `start_date` and `due_at` (no `created_at` column).
- `task_updates` identifies the actor via `user_id`; comparing against the logged-in employee's `user.id` distinguishes **You** (employee) from **Manager / Admin**.
- `task_attachments` returns `{ id, task_id, file_path, uploaded_at, url }`.
- `is_overdue` is computed by the backend and excludes `submitted` and `approved` tasks.

## 3. Modular File Structure

| File | Responsibility |
|---|---|
| `mobile/src/services/taskService.ts` | `getMyTasks`, `getTaskDetails`, `getTaskUpdates` + full TypeScript interfaces |
| `mobile/src/utils/taskUtils.ts` | Date formatting, accent color, group bucket, step dots count, event labels, coordinate check |
| `mobile/src/features/tasks/components/LoadingOverlay.tsx` | Full-area loading overlay with `zIndex: 50` and `elevation: 50` |
| `mobile/src/features/tasks/components/TaskFilterChips.tsx` | Horizontal status filter chips with live counts |
| `mobile/src/features/tasks/components/TaskCard.tsx` | Task list card matching `style-referance/my_tasks/screen.png` |
| `mobile/src/features/tasks/components/TaskLocationCard.tsx` | Geolocation preview, reverse-geocoded place name (`expo-location`), radius badge, **Open in Maps** button (hidden when no coords) |
| `mobile/src/features/tasks/components/TaskAttachmentsSection.tsx` | Horizontal proof image gallery using Bearer JWT headers |
| `mobile/src/features/tasks/components/TaskHistoryTimeline.tsx` | Chronological updates timeline distinguishing employee vs Manager/Admin entries |
| `mobile/src/features/tasks/screens/MyTasksScreen.tsx` | Filterable, grouped task list with filter preservation and Dashboard param support |
| `mobile/src/features/tasks/screens/TaskDetailsScreen.tsx` | Read-only details screen matching `style-referance/task_details/screen.png` |

## 4. Business Rules Reflected

- **Overdue is derived:** Tasks with `is_overdue: true` display as `Overdue` only when status is neither `submitted` nor `approved`.
- **Location hiding:** Tasks without valid `latitude`/`longitude` omit the `TaskLocationCard` and inline coordinate row entirely.
- **Filter preservation:** Selected filter state lives in `MyTasksScreen`, so navigating to `TaskDetails` and back keeps the active filter intact; tapping a Dashboard status pill passes `{ statusFilter, overdueOnly }` via `route.params`.
- **Loading overlay:** Both screens use `LoadingOverlay` with `zIndex: 50` / `elevation: 50` while fetching data.

## 5. Seeded Test Tasks (Rohan Sharma — `rohan@worksphere.io`)

All 5 seeded tasks were reset to **`assigned`** (intermediate timeline entries cleared) so you can test every stage fresh from acceptance onward:

| Task ID | Title | Priority | Status | Location | Deadline Note |
|---|---|---|---|---|---|
| `35` | Generator Oil Level Check | High | `assigned` | `12.9716, 77.5946` (150 m) | Yesterday → **Overdue** |
| `36` | HVAC Compressor Inspection | High | `assigned` | `12.9352, 77.6245` (100 m) | Today +4h |
| `37` | Transformer Thermal Scan | Medium | `assigned` | `12.9698, 77.7500` (120 m) | Tomorrow |
| `38` | Weekly Safety Checklist Review | Low | `assigned` | None (hidden in UI) | +3 days |
| `39` | Panel Breaker Calibration | Medium | `assigned` | `12.9141, 77.6387` (100 m) | Yesterday → **Overdue** |

## 6. Agreed Status Labels & Rejection Rule

| Backend State | Display Status (Employee & Admin) |
|---|---|
| `assigned` | **Assigned** (including after Admin denies a rejection request — Reject stays disabled via `REJECTION_ALREADY_DENIED`) |
| `accepted` / `in_progress` (incl. after changes requested) | **In Progress** |
| `rejection_status === "pending"` | **Rejection Review** |
| `submitted` | **In Review** |
| `approved` | **Completed** |

- **Rejection button rules:**
  - When status is `assigned` and priority is **`High`**: show the **Reject** button **disabled** (High-priority tasks cannot be rejected).
  - When status is `assigned` and priority is **`Medium` or `Low`**: **Reject** button is enabled (requires mandatory reason; max 1 Admin-approved rejection per employee per calendar month, enforced by backend).
  - Once a task moves from `assigned` to `in_progress` (or beyond), employees **cannot reject** it — the **Reject** option is completely hidden/removed from `TaskDetailsScreen`.

## 7. Acceptance & Rejection Request Workflow

- **Confirmation & feedback on Accept:** Tapping **Accept task** opens a confirmation prompt warning that tasks cannot be rejected once started, calls `PATCH /api/v1/tasks/:id/accept`, refreshes details, and shows a success alert.
- **Backend `rejection_summary` on `GET /api/v1/tasks/:id`:** Computed server-side from `task_updates` (no schema change) returning `{ month, approved_this_month, max_per_month, limit_reached, can_request, latest_request, latest_decision }`.
- **Separate `RejectionStatusCard`:** Displays **Pending (`Rejection Request Pending`)**, **Approved (`Rejection Approved`)**, or **Denied (`Rejection Denied`)** with submitted reason and Admin remarks separately from ordinary task history.
- **`RejectionRequestScreen`:** Displays task title, priority badge, deadline, monthly quota (`X/1`), mandatory reason field (min 5 chars), duplicate-submit protection, and friendly error mapping for `HIGH_PRIORITY_NOT_REJECTABLE`, `REJECTION_LIMIT_REACHED`, `REJECTION_ALREADY_PENDING`, `INVALID_TASK_STATUS`, and `FORBIDDEN`.

## 8. Verification

- `cd mobile && npx tsc --noEmit`: Passed with 0 errors.
- Seeded 5 diverse tasks through `POST /api/v1/tasks` using Admin login (all `201 Created`).
