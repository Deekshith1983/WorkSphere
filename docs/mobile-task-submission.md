# Mobile Task Submission and Review Workflow

This document covers the employee **Task Submission** screen and **Submission / Admin Review** status handling (`mobile/src/features/tasks/`).

## 1. Backend Contract Verification

| Method | Endpoint | Caller | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/tasks/:id/submit` | Employee | Submit `in_progress` task with `{ note }` (final work summary); transitions to `submitted` and notifies Admins |
| `GET` | `/api/v1/tasks/:id` | Shared | Returns task metadata, `updates`, `attachments`, and `is_overdue` (`false` when `submitted`/`approved`) |
| `GET` | `/api/v1/tasks/:id/updates` | Shared | Returns chronological `task_updates` containing submissions, Admin approvals, and requested changes |
| `PATCH` | `/api/v1/tasks/:id/review` | Admin **only** | Mobile app never invokes this endpoint; Admin approves (`approved`) or requests changes (`in_progress`) |

### Storage Verification (No Schema Changes Needed)
- Final work summary is stored as a `task_updates` row with `status = "submitted"` and `note = <summary>`.
- Admin approval is stored with `status = "approved"` and optional remarks in `note`.
- Admin requested changes are stored with `status = "in_progress"` (authored by Admin `user_id`) and feedback in `note`.
- Backend automatically dispatches notifications (`task_submitted` to Admin, `task_approved` / `task_changes_requested` to employee).

## 2. Mobile Files Added / Updated

| File | Responsibility |
|---|---|
| `mobile/src/services/taskService.ts` | Added `submitTask(taskId, note)` |
| `mobile/src/features/tasks/components/ReviewStatusCard.tsx` | Dedicated card displaying **In Review · Submitted**, **Completed · Approved**, or **Changes Requested** with timestamps, final summary, and Admin feedback |
| `mobile/src/features/tasks/screens/TaskSubmissionScreen.tsx` | Review screen showing task metadata, uploaded attachments, previous updates, mandatory final work summary (min 10 chars), **reusable Camera & Gallery proof photo picker (`AttachmentPickerSection`)**, confirmation dialog, duplicate-submit guard, preserves text & unsent photos on failure |
| `mobile/src/features/tasks/screens/TaskDetailsScreen.tsx` | Displays `ReviewStatusCard` above history timeline |
| `mobile/src/features/tasks/screens/TaskProgressScreen.tsx` | Added **Proceed to Submit Work** shortcut when `status === "in_progress"` |

## 3. Business Rules Enforced

- Final work summary is mandatory on mobile (min 10 chars).
- Confirmation dialog warns that progress updates are paused while awaiting review.
- `submitted` tasks are **never** marked overdue (verified on backend with past deadline).
- Progress updates and duplicate submissions are blocked while `submitted` or `approved`.
- Employees cannot approve/review their own tasks (`403 Forbidden`).
- Admin-requested changes return the task to `in_progress` with feedback shown clearly in `ReviewStatusCard`, allowing additional updates, photos, and resubmission.
- On submission failure, the entered summary is preserved for retry.

## 4. Verification Results

1. **Mobile TypeScript (`cd mobile && npx tsc --noEmit`):** Verified clean after final edit.
2. **Backend E2E check** (temp employee/task cleaned up afterward): **8/8 PASSED**:
   - Submit blocked before `in_progress` (`409`)
   - Submit succeeds and `is_overdue === false` even past deadline (`200`)
   - Duplicate submit blocked (`409`)
   - Progress update blocked while `submitted` (`409`)
   - Employee forbidden from reviewing own task (`403`)
   - Admin `request_changes` returns task to `in_progress` (`200`)
   - Resubmit + Admin `approve` completes task (`200`)
   - Submit blocked after `approved` (`409`)
