# Mobile Navigation System

## 1. Navigation Architecture

WorkSphere Mobile uses **React Navigation v7** combining a **Root Native Stack**, a **Bottom Tab Navigator** (5 tabs), and per-tab **Native Stack Navigators**. Each tab preserves its own navigation stack when switching tabs.

```text
RootStack
├── AuthStack (when unauthenticated)
│   ├── Login
│   └── ChangePassword
│
└── Authenticated Routes (when authenticated)
    ├── MainTabs
    │   ├── HomeTab → HomeStack
    │   │   └── Dashboard
    │   ├── TasksTab → TasksStack
    │   │   ├── MyTasks
    │   │   ├── TaskDetails
    │   │   ├── TaskProgress
    │   │   ├── TaskSubmission
    │   │   └── RejectionRequest
    │   ├── AttendanceTab → AttendanceStack
    │   │   ├── Attendance
    │   │   ├── CheckIn (tab bar hidden)
    │   │   ├── CheckOut (tab bar hidden)
    │   │   └── AttendanceHistory
    │   ├── IssuesTab → IssuesStack
    │   │   ├── MyIssues
    │   │   ├── ReportIssue
    │   │   └── IssueDetails
    │   └── ProfileTab → ProfileStack
    │       ├── Profile
    │       ├── EditProfile
    │       └── Settings
    ├── Notifications
    └── AnnouncementDetails
```

---

## 2. Files (`mobile/src/navigation/`)

| File | Responsibility |
|---|---|
| `navigationTypes.ts` | Strongly-typed param lists for all navigators + `navigationRef` for deep linking / push notifications |
| `RootNavigator.tsx` | `NavigationContainer`, theme, Auth vs Authenticated conditional stacks, `Notifications` inbox, and `AnnouncementDetails` |
| `AuthNavigator.tsx` | `Login` and `ChangePassword` stack |
| `MainTabNavigator.tsx` | 5 bottom tabs (manual tap **and** swipe left/right via `SwipeableTabWrapper`), active teal highlight, safe-area padding, smooth `shift` transition, hides tab bar on `CheckIn`/`CheckOut` |
| `SwipeableTabWrapper.tsx` | Gesture-based horizontal swipe wrapper (`react-native-gesture-handler` + `react-native-worklets`); enabled only on each tab's root screen and yields to vertical scrolling |
| `HomeNavigator.tsx` | `Dashboard` stack |
| `TasksNavigator.tsx` | `MyTasks`, `TaskDetails`, `TaskProgress`, `TaskSubmission`, `RejectionRequest` |
| `AttendanceNavigator.tsx` | `Attendance`, `CheckIn`, `CheckOut`, `AttendanceHistory` |
| `IssuesNavigator.tsx` | `MyIssues`, `ReportIssue`, `IssueDetails` |
| `ProfileNavigator.tsx` | `Profile`, `EditProfile`, `Settings` |

---

## 3. Auth Separation & Back-Button Safety

- Authenticated routes and `AuthStack` are conditionally swapped inside `RootNavigator`. When `isAuthenticated` switches to `false` on logout or session expiry, React Navigation unmounts the authenticated navigator history so users **cannot** press Android back into protected screens.
- `RootNavigator` currently accepts `isAuthenticated?: boolean` (default `true` for previewing all tabs until Zustand + SecureStore auth state is connected in the next step).
- `navigationRef` is exported from `navigationTypes.ts` so push notifications can navigate directly to tasks, issues, announcements, or notifications.

---

## 4. Verification

- `npx tsc --noEmit` inside `mobile/` passed with **zero errors** across all 9 navigation files, 22 placeholder screens, and `App.tsx`.
- Manual runtime check on device/emulator (tab switching state preservation, Android hardware back button, hidden tab bar on `CheckIn`/`CheckOut`) can be run via `npm run android` in `mobile/`.

## Related Documents

- [Mobile Application Architecture](./mobile-architecture.md)
- [Mobile Design System](./mobile-design-system.md)
