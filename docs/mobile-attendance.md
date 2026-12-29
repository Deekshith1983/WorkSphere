# Mobile Attendance Module

This document covers the employee **Attendance**, **Check In**, **Check Out**, and **Attendance History** implementation in `mobile/src/features/attendance/`, connected to the live Node.js backend.

## 1. Important Product Rule Alignment

- **No selfie capture / no camera upload:** Per our agreed WorkSphere architecture, attendance selfies and face matching were removed. `POST /api/v1/attendance/check-in` and `POST /api/v1/attendance/check-out` are **JSON-only** and verify:
  1. Foreground **location permission** granted
  2. Device **location services (GPS)** enabled (`location_enabled: true`)
  3. **Haversine geofence radius** against the active task site (or `office_settings` fallback)
  4. **Registered device ID** (`users.device_id`)
- **Two statuses only (`Present` / `Absent`):**
  - Updated `backend/src/services/attendance.service.ts` (`computeDailyStatus`) so daily status returns **`Present`** when checked in and **`Absent`** when no check-in exists.
  - Because every action looks up the record strictly by today's date (`attendanceRepository.findByUserAndDate(userId, todayStr)`), forgetting to check out on a previous day never blocks starting the next day with a fresh Check In, and yesterday's missed check-out cannot be completed the next day.
- **Location gate:** Both `Check In` and `Check Out` buttons stay **disabled** until **both** location permission is granted and device GPS services are turned on.
- **Site-locked task updates (`ensureAttendanceMatchesTaskSite` in `backend/src/services/task.service.ts`):**
  - Check-in and check-out can be at different allocated task sites (e.g., check in at Site A, check out at Site B).
  - Location-based tasks can only be updated (`POST /tasks/:id/updates`), receive proof photos (`POST /tasks/:id/attachments`), or be submitted (`POST /tasks/:id/submit`) if **either** today's `check_in` OR today's `check_out` coordinates are within that task's `radius_m` (otherwise `403 ATTENDANCE_REQUIRED_FOR_SITE` or `403 SITE_MISMATCH`).
  - Tasks without coordinates remain unrestricted.

## 2. Backend API Integration

| Method | Endpoint | Body / Query | Purpose |
|---|---|---|---|
| `GET` | `/api/v1/attendance/today` | — | Today's status (`Present`/`Absent`), record, and `allowed_sites` |
| `POST` | `/api/v1/attendance/check-in` | `{ location_enabled, latitude, longitude, device_id }` | Record daily check-in |
| `POST` | `/api/v1/attendance/check-out` | `{ location_enabled, latitude, longitude, device_id }` | Record daily check-out |
| `GET` | `/api/v1/attendance/my-attendance` | `?from_date&to_date&page&limit` | Attendance history |

## 3. Mobile Files Added / Updated

| File | Responsibility |
|---|---|
| `mobile/src/services/attendanceService.ts` | `getToday`, `checkIn`, `checkOut`, `getMyAttendance` + types (`Present` \| `Absent`) |
| `mobile/src/hooks/useLocationStatus.ts` | Checks foreground permission + GPS enabled state, fetches high-accuracy coordinates |
| `mobile/src/features/attendance/components/LocationGateBanner.tsx` | Prompts user to grant permission or enable GPS when missing |
| `mobile/src/features/attendance/screens/AttendanceActionScreen.tsx` | Shared full-screen GPS + device-verified Check In / Check Out screen |
| `mobile/src/features/attendance/screens/CheckInScreen.tsx` | Check-in wrapper |
| `mobile/src/features/attendance/screens/CheckOutScreen.tsx` | Check-out wrapper |
| `mobile/src/features/attendance/screens/AttendanceScreen.tsx` | Hero shift card (`Present`/`Absent`), working hours, check-in/out times, late/in-time badge, location-gated button, recent 4 history rows |
| `mobile/src/features/attendance/screens/AttendanceHistoryScreen.tsx` | Filterable history (`All`, `Today`, `This Week`, `This Month`) with expandable GPS coordinates & working hours |

## 4. Database Tables Connected (via Backend)

- `attendance` (unique `(user_id, date)`, timestamps, coordinates, `is_late`)
- `office_settings` (office coordinates, radius, start time)
- `tasks` (active task site coordinates & radius)
- `users` (`device_id` check)

## 5. Verification Results

1. **Backend build:** `npm run build` exited `0`.
2. **Mobile TypeScript (`cd mobile && npx tsc --noEmit`):** Passed with 0 errors.
3. **Backend E2E check** (temp employee/task/attendance cleaned up afterward): **8/8 PASSED**:
   - Before check-in → `Absent`
   - `location_enabled: false` → `400 LOCATION_DISABLED`
   - Outside geofence → `403 OUTSIDE_GEOFENCE`
   - Inside radius → `201`, `Present`
   - Duplicate check-in → `409 ALREADY_CHECKED_IN`
   - Check-out inside radius → `200`, `Present` with `working_hours`
   - Duplicate check-out → `409 ALREADY_CHECKED_OUT`
   - History returns `Present` record
