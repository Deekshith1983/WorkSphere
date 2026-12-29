# Mobile Unified My Tasks (Regular + Issue-Based Tasks)

This document covers the unified **My Tasks** experience combining **Regular Tasks** and **Issue-based Tasks** (issues converted to tasks via `tasks.issue_id`) without duplicating database records.

## 1. Backend Enhancements (Zero Schema Changes)

Extended existing responses in `backend/src/services/task.service.ts`:
- **`GET /api/v1/tasks/my-tasks`:** Each task item now includes:
  - `origin`: `"task"` (regular) or `"issue"` (linked via `tasks.issue_id`)
  - `original_issue`: `{ id, title, status } | null`
- **`GET /api/v1/tasks/:id`:** Now includes:
  - `origin`: `"task"` or `"issue"`
  - `original_issue`: `{ id, title, description, latitude, longitude, status, created_at, attachments } | null` (uses `/api/v1/files/issue/:id`)

## 2. Mobile Updates

| File | Responsibility |
|---|---|
| `mobile/src/services/taskService.ts` | Added `OriginalIssueSummary`, `OriginalIssueDetails`, `origin`, and `original_issue` fields |
| `mobile/src/features/tasks/components/TaskCard.tsx` | Added **origin pill** (`Regular Task` vs `Issue-based Task · Issue #<id>`) and `"From issue: <title>"` reference |
| `mobile/src/features/tasks/components/OriginalIssueCard.tsx` | Read-only **Original Reported Issue** card on `TaskDetailsScreen` with issue ID, status, description, coordinates, and authenticated issue photos (`TaskAttachmentsSection`) |
| `mobile/src/features/tasks/screens/TaskDetailsScreen.tsx` | Renders `OriginalIssueCard` when `task.original_issue` is present |
| `mobile/src/features/tasks/screens/MyTasksScreen.tsx` | Added **Search bar** (title, description, original issue title/ID) and **Sort chips** (`Nearest deadline`, `Recently assigned`, `Highest priority`, `Lowest priority`) across all filters (`All`, `Assigned`, `Accepted`, `In Progress`, `Submitted`, `Approved`, `Overdue`) |

## 3. Separation of Concerns

- **My Issues:** Reporter tracks the original issue, Admin assignment, and `linked_task_id` — cannot modify task status/assignment or see private rejection discussions.
- **My Tasks:** Assignee manages regular tasks and issue-based tasks identically through `assigned → accepted → in_progress → submitted → approved` (including rejection limits & site-locked updates).

## 4. Verification Results

1. **Backend build:** `npm run build` exited `0`.
2. **Mobile TypeScript (`cd mobile && npx tsc --noEmit`):** Passed with 0 errors.
3. **Backend E2E check** (2 temp employees, 1 regular task, 1 issue converted to task, cleaned up afterward): **4/4 PASSED**:
   - Assignee sees both regular (`origin: "task"`) and issue-based (`origin: "issue"`, `original_issue.id`) tasks **once each**
   - `GET /tasks/:id` returns full `original_issue` metadata
   - Reporter sees issue in `My Issues` with `linked_task_id`, **not** as an assigned task in `My Tasks`
   - Reporter forbidden (`403`) from viewing the assignee's task details
