# Mobile Application Architecture

## 1. Purpose & Overview

The WorkSphere Employee Mobile App (`mobile/`) is built with **React Native, Expo (development build), and TypeScript**, structured around a **feature-based architecture**. Screens and UI components remain cleanly separated from Axios API services, Zustand state, and reusable helpers.

> **Current status:** Folder architecture, entry point delegation, and shared base config/types are established. Theme, navigation, API client, authentication, and feature screens will be implemented in subsequent steps.

---

## 2. Folder Structure

```text
mobile/
├── App.tsx                       # Main application root component
├── index.ts                      # Expo root registration (unchanged)
└── src/
    ├── components/               # Shared reusable UI components (used across features)
    ├── features/                 # Individual feature modules
    │   ├── auth/
    │   ├── home/
    │   ├── tasks/
    │   ├── attendance/
    │   ├── issues/
    │   ├── announcements/
    │   ├── notifications/
    │   └── profile/
    ├── navigation/               # React Navigation stacks & bottom tab config
    ├── services/                 # Axios client & backend API service modules
    ├── store/                    # Zustand global state stores
    ├── hooks/                    # Shared custom React hooks
    ├── constants/                # App-wide UPPER_SNAKE_CASE constants
    ├── types/                    # Shared TypeScript interfaces (API envelope, pagination)
    ├── utils/                    # Shared helper functions
    └── config/                   # Runtime configuration (env.ts)
```

---

## 3. Feature Module Structure

Every module under `src/features/<feature>/` follows the same layout:

```text
src/features/<feature>/
├── screens/      # Feature screens (e.g. TaskDetailsScreen.tsx)
├── components/   # Feature-only UI components (e.g. TaskCard.tsx)
├── hooks/        # Feature-specific hooks (e.g. useTasks.ts)
└── types/        # Feature-specific TypeScript types (e.g. Task.ts)
```

- Screens never contain raw Axios calls—they delegate to `src/services/` or feature hooks.
- Components used by only one feature stay inside `features/<feature>/components/`.
- Components shared by multiple features live in `src/components/`.

---

## 4. Naming Conventions

| Item | Convention | Example |
|---|---|---|
| Components | `PascalCase` | `TaskCard.tsx` |
| Screens | `PascalCase` + `Screen` | `TaskDetailsScreen.tsx` |
| Hooks | `camelCase` prefixed with `use` | `useTasks.ts` |
| Services | `camelCase` + `Service` | `taskService.ts` |
| Utilities | `camelCase` | `dateUtils.ts` |
| Types | `PascalCase` | `Task.ts` |
| Constants | `UPPER_SNAKE_CASE` | `API_BASE_URL` |

Keep each file focused on a single primary responsibility.

---

## 5. Starter Files

- [mobile/App.tsx](../mobile/App.tsx) — minimal WorkSphere root component (kept at root instead of `src/app/` so Expo CLI does not treat it as Expo Router).
- [mobile/src/config/env.ts](../mobile/src/config/env.ts) — reads `EXPO_PUBLIC_API_BASE_URL` with local default `http://localhost:3000/api/v1`.
- [mobile/src/constants/index.ts](../mobile/src/constants/index.ts) — exports `API_BASE_URL` and `API_TIMEOUT_MS`.
- [mobile/src/types/index.ts](../mobile/src/types/index.ts) — shared `ApiSuccessResponse<T>`, `ApiErrorResponse`, and `PaginationMeta` matching the backend JSON envelope.

## Related Documents

- [API Foundation](./api-foundation.md)
- [Authentication & Authorization](./authentication-authorization.md)
