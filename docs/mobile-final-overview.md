# WorkSphere Employee Mobile Application — Final Integration Overview

> **Date:** 2026-12-30  
> **App Name:** `WorkSphere` (`com.worksphere.app`)  
> **Scheme:** `worksphere://`  
> **Firebase Project:** `worksphere-6faad`  
> **Status:** All employee modules implemented, integrated with the Node.js/Express/SQLite backend, and verified (`backend`: `npm run build` exit `0`; `mobile`: `npx tsc --noEmit` exit `0`).

---

## 1. Architecture & Technology Stack

- **Framework:** React Native `0.88.2` + Expo `~58.1.5` (development build) + React `19.3.0` + TypeScript `~6.0.3`
- **Navigation:** `@react-navigation/native` (`7.x`), `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`
- **State Management:** Zustand (`authStore`, `notificationStore`)
- **Networking:** Single centralized Axios instance (`src/services/apiClient.ts`)
- **Secure Storage:** `expo-secure-store` (JWT access token, device identifier, FCM token, onboarding permissions flag)
- **Device & Platform:** `expo-application` (deterministic Android ID for device binding), `expo-location`, `expo-image-picker`, `expo-notifications`, `expo-device`, `expo-constants`
- **Backend:** Node.js + Express + TypeScript + `better-sqlite3` + Zod + Multer + `bcrypt` + `jsonwebtoken` + `firebase-admin` + `nodemailer`

---

## 2. Project Folder Structure (`mobile/src/`)

```text
src/
├── components/           # Reusable UI primitives (AppButton, AppCard, AppHeader, AppInput,
│                         # AppText, AuthenticatedImage, EmptyState, ErrorState,
│                         # NotificationBellButton, PriorityBadge, StatusBadge, StepDots)
├── config/               # Runtime environment configuration (env.ts)
├── features/
│   ├── announcements/    # AnnouncementsScreen, AnnouncementDetailsScreen
│   ├── attendance/       # AttendanceScreen, CheckInScreen, CheckOutScreen, AttendanceHistoryScreen
│   ├── auth/             # SplashScreen, LoginScreen, ForgotPasswordScreen, ResetLinkSentScreen,
│   │                     # ChangePasswordScreen (forced 2-field / reset-token / normal 3-field)
│   ├── home/             # DashboardScreen + hero, task overview, overdue tasks, upcoming (<2d),
│   │                     # announcements preview
│   ├── issues/           # MyIssuesScreen, ReportIssueScreen, IssueDetailsScreen
│   ├── notifications/    # NotificationsScreen (in-app read-only except announcements)
│   ├── profile/          # ProfileScreen, EditProfileScreen, SettingsScreen
│   └── tasks/            # MyTasksScreen, TaskDetailsScreen, RejectionRequestScreen,
│                         # TaskProgressScreen, TaskSubmissionScreen
├── navigation/           # RootNavigator, AuthNavigator, MainTabNavigator, per-tab stacks,
│                         # navigationTypes.ts
├── services/             # apiClient, apiError, tokenStorage, authService, employeeService,
│                         # taskService, attendanceService, issueService, notificationService,
│                         # announcementService, pushNotificationService, permissionsService,
│                         # healthService, uploadService
├── store/                # authStore.ts, notificationStore.ts
├── theme/                # Design tokens (colors, typography, spacing, radius, sizes)
├── types/                # Shared API & pagination types
└── utils/                # dateUtils, taskUtils, deviceId, authErrorMessages, notificationRouter
```

---

## 3. Navigation Structure

- **RootStack** (`RootNavigator.tsx`):
  - `hydrating` → `SplashScreen`
  - `unauthenticated` → `AuthNavigator` (`Login`, `ForgotPassword`, `ResetLinkSent`, `ChangePassword`)
  - `password_change_required` → forced `ChangePasswordScreen` (cannot be bypassed)
  - `authenticated`:
    - `MainTabs` (`HomeTab`, `TasksTab`, `AttendanceTab`, `IssuesTab`, `ProfileTab`)
    - `Notifications`
    - `Announcements`
    - `AnnouncementDetails`
- Deep link configured: `worksphere://reset-password?token=<JWT>` → `Auth` → `ChangePassword`.
- Tab bar hides on full-screen workflows (`CheckIn`, `CheckOut`, `TaskProgress`, `TaskSubmission`, `RejectionRequest`, `ReportIssue`, `ChangePassword`) and on keyboard open.
- `popToTopOnBlur: true` and `initial: false` prevent cross-tab nested navigation overlap.

---

## 4. Authentication, Device Binding & Session Security

- **JWT Storage:** Stored exclusively in `expo-secure-store` (`worksphere_access_token`). Never in plain Zustand state or `AsyncStorage`.
- **Role Guard:** Backend blocks Admin logins on mobile (`403 MOBILE_ROLE_NOT_ALLOWED`); inactive employees are blocked.
- **Device Binding:** Deterministic per-device ID (`ws-android-${Application.getAndroidId()}` on Android, Keychain-persisted ID on iOS) — survives app uninstall/reinstall/Clear Data and enforces the one-device-per-employee policy. Separate from the FCM push token.
- **Dual-Mode Password Change:**
  - First-login temporary password / email reset token: **2 fields** (`New Password`, `Confirm New Password`).
  - Normal authenticated change (`Profile → Settings → Change Password`): **3 fields** (`Current Password`, `New Password`, `Confirm New Password`).
  - Strong password rules enforced on both client and backend (min 8 chars, upper, lower, number, special char).
- **Logout & 401 Handling:** Best-effort FCM unregister + backend `/auth/logout`, clears `SecureStore` JWT, clears `notificationStore`, clears in-memory `AuthenticatedImage` cache, and immediately switches navigation to `Auth` (Android back cannot return to protected screens).

---

## 5. Backend API Integration & File Uploads

- **All** HTTP calls use `src/services/apiClient.ts` (zero stray `axios` or `fetch` calls).
- **Environment:** `EXPO_PUBLIC_API_BASE_URL` in `mobile/.env` (never `localhost`/`127.0.0.1` on a physical Android phone; use LAN IP in dev or HTTPS URL in production).
- **Protected Image Loading:** `AuthenticatedImage` fetches images via `apiClient` (`responseType: "arraybuffer"`), converts to base64 `data:` URI, and caches in memory — avoiding Android Fresco `Authorization` header drop bugs across task attachments, issue photos, and profile photos.
- **Multipart Uploads:** Field names match backend Multer config (`photos` for tasks/issues, `photo` for profile photo). Accepted formats: JPEG, PNG, WebP (max 5 MB).

---

## 6. Firebase Cloud Messaging (FCM) & Role-Based Notifications

- **Project Alignment:** Verified across all three config files:
  - `backend/firebase-service-account.json` → `worksphere-6faad`
  - `mobile/google-services.json` → `worksphere-6faad`
  - `mobile/android/app/google-services.json` → `worksphere-6faad`
- **Permission Onboarding:** On fresh install/reinstall, `permissionsService.ts` prompts sequentially right after login: Notifications → Media/Gallery → Camera → Location.
- **Android Delivery:** High-priority FCM payload targeting channel `worksphere_default` with `sound: "default"` and per-user `notification_id` in `data`.
- **Foreground / Background / Terminated:**
  - Foreground handler configured immediately upon authentication (`shouldShowBanner`, `shouldShowList`, `shouldPlaySound`).
  - Outside-app push tap marks `notification_id` as read and routes via `notificationRouter.ts` (`TaskDetails`, `IssueDetails`, `AnnouncementDetails`).
  - Inside the **Notifications** screen, **only announcements** are clickable and open `AnnouncementDetails`; task/issue notification cards are strictly read-only.
- **Role-Based Rules:**
  - Employees receive only their own targeted notifications (`task_assigned`, `task_reassigned`, `task_rejection_approved`, `task_rejection_denied`, `task_changes_requested`, `task_approved`, `issue_in_progress`/`issue_completed` to reporter, `announcement`).
  - Admins receive `issue_reported`, `task_rejection_requested`, `task_submitted`.
  - No attendance notifications (check-in / late / check-out) are sent to any role.

---

## 7. Build, Environment & EAS Instructions

### Development Environment (`mobile/.env`)
```env
EXPO_PUBLIC_API_BASE_URL=http://<YOUR_LAN_IP>:5000/api/v1
EXPO_PUBLIC_API_TIMEOUT_MS=15000
```

### Android Dev Build (local)
```bash
cd mobile
npx expo run:android
```

### EAS Build (`mobile/eas.json` configured)
```bash
cd mobile
# Internal development client APK
eas build --platform android --profile development

# Internal testable release APK
eas build --platform android --profile preview

# Play Store AAB
eas build --platform android --profile production
```

> Never commit `firebase-service-account.json`, `google-services.json`, or `.env` files containing production secrets.

---

## 8. Final Audit Summary & Intentional Product Decisions

- **Static audit:** `0` `console.log` calls, `0` `TODO`/`FIXME` comments, `0` `ScreenPlaceholder` usages, `0` hardcoded `unreadCount` values, `0` direct `axios`/`fetch` calls outside `apiClient.ts`.
- **Type & build checks:** `backend` `npm run build` exited `0`; `mobile` `npx tsc --noEmit` exited `0`.
- **Confirmed product decisions (aligned with latest user requirements):**
  1. **Attendance:** GPS-only check-in/check-out (no selfies, no late badge, no attendance notifications); statuses are `Present`, `Incomplete`, `Absent`; history excludes today.
  2. **Role visibility:** Admin sees full issue↔task links; Reporter sees only their reported issue; Assignee sees only a task.
  3. **In-app Notifications:** Task/issue cards are read-only in `NotificationsScreen`; only announcements redirect inside the app. External push taps redirect and mark read.
  4. **Dashboard:** Overdue section shows top 3 longest-overdue tasks (priority + expiry only); Upcoming deadlines shows tasks due within `< 2 days`; Pending Activities section removed; Announcements preview section added.
  5. **My Tasks:** Search bar and sort selector removed per request; status filter chips and nearest-deadline grouping retained.
  6. **Task Submission:** `TaskHistoryTimeline` removed from `TaskSubmissionScreen` (kept on `TaskProgressScreen` / `TaskDetailsScreen`).
  7. **Announcements:** No announcement read/unread table or attachments exist in the backend schema, so neither was invented.
  8. **Emergency contact:** Not present in `users` table; can be added via migration if needed.
