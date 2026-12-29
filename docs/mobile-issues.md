# Mobile Issue Reporting and Tracking Module

This document covers the employee-side **My Issues**, **Report Issue**, and **Issue Details** screens in `mobile/src/features/issues/`, connected to the live Node.js backend.

## 1. Backend Contract Verified

| Method | Endpoint | Format | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/issues` | JSON (`{ title, description?, latitude?, longitude? }`) | Report new issue (GPS coordinates are optional) |
| `POST` | `/api/v1/issues/:id/attachments` | Multipart field **`photos`**, max 5 files, max 5 MB (JPEG/PNG/WebP) | Upload issue photos separately after creation |
| `GET` | `/api/v1/issues/my-issues` | Query: `status`, `page`, `limit` | Retrieve issues reported by the authenticated employee |
| `GET` | `/api/v1/issues/assigned` | Query: `status`, `page`, `limit` | Exposed on `issueService` for assigned issues |
| `GET` | `/api/v1/issues/:id` | — | Returns issue details, `attachments`, `reporter_name`, and reporter-safe `linked_task` summary (no internal rejection discussions) |

Admin-only and assigned-employee endpoints (`assign`, `start`, `complete`, `convert-to-task`) are **not** invoked from the reporter screens.

## 2. Mobile Files Added / Updated

| File | Responsibility |
|---|---|
| `mobile/src/services/issueService.ts` | `reportIssue`, `getMyIssues`, `getAssignedIssues`, `getIssueDetails`, `uploadAttachments` |
| `mobile/src/navigation/MainTabNavigator.tsx` | Hides bottom tab bar on `ReportIssue` so the keyboard never overlaps the form |
| `mobile/src/features/issues/screens/MyIssuesScreen.tsx` | Filterable list (`All`, `Reported`, `Assigned`, `In Progress`, `Completed`), `+ Report new issue`, GPS & `Task #id` indicators, `StepDots`, pull-to-refresh, `LoadingOverlay` |
| `mobile/src/features/issues/screens/ReportIssueScreen.tsx` | Reuses `AttachmentPickerSection` (Camera + Gallery, JPEG/PNG/WebP max 5 MB) + optional GPS capture (`useLocationStatus`) + validation + preserves form & retries photo upload if issue creation succeeded and upload failed |
| `mobile/src/features/issues/screens/IssueDetailsScreen.tsx` | Read-only tracking view with status & step dots, description, assignment & deadline, **Linked Task** card when converted, `TaskLocationCard`, and authenticated photos gallery |

## 3. Issue-to-Task Conversion Handling

- Issues remain in `issues`, linked via `tasks.issue_id`.
- `GET /api/v1/issues/:id` returns `linked_task: { id, title, status, due_at } | null` without exposing private rejection discussions.
- `MyIssuesScreen` displays a `Task #<id>` pill, and `IssueDetailsScreen` renders a dedicated **Linked Task** card.

## 4. Verification Results

1. **Mobile TypeScript (`cd mobile && npx tsc --noEmit`):** Passed with 0 errors.
2. **Backend E2E check** (temp employee/issue/task/file cleaned up afterward): **6/6 PASSED**:
   - Report issue with GPS → `201`, `status: "reported"`
   - Upload PNG under `"photos"` → `201`
   - `GET /issues/my-issues` returns issue → `200`
   - Admin converts issue to linked task → `201`
   - `GET /issues/:id` returns attachments & reporter-safe `linked_task` → `200`, `status: "assigned"`
   - Reporter forbidden from assigning issue → `403`
