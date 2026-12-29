# Mobile Task Progress Reporting and Attachments

This document covers the **Task Progress** workflow and image attachment uploads in the **WorkSphere Employee Mobile App** (`mobile/src/features/tasks/`).

## 1. Backend Contract Verification

| Method | Endpoint | Purpose | Notes |
|---|---|---|---|
| `PATCH` | `/api/v1/tasks/:id/start` | Start an accepted task | Transitions `accepted` → `in_progress`, adds `"Task started"` to `task_updates` |
| `POST` | `/api/v1/tasks/:id/updates` | Add a progress update | Body: `{ note }` (1–2000 chars); allowed only when `status === "in_progress"` |
| `POST` | `/api/v1/tasks/:id/attachments` | Upload task proof images | Multipart field name: **`photos`**, max **5 files/request**, max **5 MB/file** |
| `GET` | `/api/v1/tasks/:id/updates` | Fetch chronological task history | Entries identify actor via `user_id` |
| `GET` | `/api/v1/tasks/:id` | Fetch task details, updates, attachments | Attachments return `{ id, task_id, file_path, uploaded_at, url }` |

### Supported File Formats (`backend/src/middleware/upload.ts`)
- **Allowed:** `image/jpeg`, `image/jpg`, `image/png`, `image/webp` only.
- **Not supported:** PDFs and office documents are rejected by the backend (`400 INVALID_FILE_TYPE`), so the mobile app offers **Camera** and **Gallery** image selection only.
- **No deletion endpoint:** Uploaded attachments stored on the backend cannot be deleted by employees; only unsent local previews can be removed before upload.
- **Task-level linkage:** Attachments link to `tasks.id` via `task_attachments`, not to an individual `task_updates` row.
- **Separate operations:** Progress notes and photo uploads call separate endpoints; uploading attachments never auto-submits the task.

## 2. Mobile Files Added / Updated

| File | Responsibility |
|---|---|
| `mobile/src/utils/fileUtils.ts` | MIME type inference, filename fallback, size formatting, client-side JPEG/PNG/WebP + 5 MB validation |
| `mobile/src/services/taskService.ts` | Added `addProgressUpdate(taskId, note)` and `uploadAttachments(taskId, files, onProgress)` via `uploadMultipart` (`fieldName: "photos"`) |
| `mobile/src/features/tasks/components/AttachmentPickerSection.tsx` | Camera & Gallery pickers (`expo-image-picker`), permission checks, thumbnails with remove button, live upload progress bar (`0–100%`) |
| `mobile/src/features/tasks/screens/TaskProgressScreen.tsx` | Task summary, `Start Task` (when `accepted`), progress form (when `in_progress`), uploaded attachments gallery, and chronological history timeline |

## 3. Resilience & Error Handling

- Prevents duplicate submits with `submitting` state + `LoadingOverlay` (`zIndex: 50`).
- Supports submitting note-only, photos-only, or note + photos together.
- If the progress note saves successfully and the subsequent photo upload fails, the note is cleared and refreshed while the unsent photos remain selected so the employee can retry without re-selecting them.
- Handles camera/gallery permission denial, unsupported formats, >5 MB files, >5 files limit, status conflicts, and network errors cleanly.

## 4. Database Tables Connected (via Backend)

- `tasks` (`status` transition `accepted` → `in_progress`)
- `task_updates` (progress notes & timestamps)
- `task_attachments` (relative file paths under `uploads/tasks/`)

## 5. Verification Results

1. **Mobile TypeScript check (`cd mobile && npx tsc --noEmit`):** Passed with 0 errors.
2. **Backend E2E check** (temp employee/task/file cleaned up afterward): **6/6 PASSED**:
   - Update blocked before `in_progress` (`409`)
   - Start task transitions to `in_progress` (`200`)
   - Progress update saved (`201`)
   - Valid PNG upload succeeds under field `"photos"` (`201`)
   - Unsupported PDF upload rejected (`400 INVALID_FILE_TYPE`)
   - Upload does not auto-submit task (`status === "in_progress"`)
