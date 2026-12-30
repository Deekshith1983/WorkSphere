# Mobile Authentication and Session Management

This document describes the complete employee authentication, splash/session restoration, first-login temporary password change, and device-binding flow in the **WorkSphere Employee Mobile App** (`mobile/`), connected to the **WorkSphere Node.js Backend** (`backend/`).

## 1. Purpose and Overview

Only active **employee** accounts can access the WorkSphere mobile app. There is no self-registration; Admin creates employees with a temporary password. On first login, employees are bound to a single device and must replace their temporary password before accessing any operational feature.

## 2. Backend Changes Made for This Feature

A minimal, non-breaking migration was added so the backend enforces first-login temporary password changes and blocks Admin accounts on the mobile client:

### Database Migration (`004_add_must_change_password.sql`)

Table: `users`

| Column | Data type | Constraints | Purpose |
|---|---|---|---|
| `must_change_password` | `INTEGER` | `NOT NULL DEFAULT 0 CHECK (must_change_password IN (0, 1))` | Set to `1` when Admin creates a new employee; cleared to `0` after the employee sets their permanent password |

Existing Admin and employee accounts default to `0`.

### Backend Auth Rules Updated
- **`POST /api/v1/auth/login`:** Accepts optional `client: "mobile" | "web"`. When `client === "mobile"` and `user.role !== "employee"`, returns `403 MOBILE_ROLE_NOT_ALLOWED`. Returns `must_change_password` both at the top level and inside `user`.
- **`middleware/auth.ts`:**
  - `authenticate` rejects requests with `403 PASSWORD_CHANGE_REQUIRED` while `user.must_change_password === 1`.
  - `authenticateAllowPasswordChange` allows only `GET /api/v1/auth/me`, `POST /api/v1/auth/logout`, and `POST /api/v1/auth/change-password` while a temporary password change is pending.
- **`POST /api/v1/auth/change-password`:**
  - When `must_change_password === 1`: does **not** require `current_password`, rejects reusing the temporary password (`400 SAME_AS_TEMPORARY_PASSWORD`), clears `must_change_password = 0`, revokes the old token, and returns a **fresh `access_token` + updated `user`** so the app transitions directly to the Dashboard.
  - When `must_change_password === 0`: keeps requiring `current_password` and revokes the old token as before.
- **`POST /api/v1/employees`:** New employees are created with `must_change_password = 1`.

## 3. Connected API Endpoints

| Method | Endpoint | Auth Middleware | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/auth/login` | Public (rate-limited) | Authenticate employee (`email`, `password`, `device_id`, `client: "mobile"`) |
| `GET` | `/api/v1/auth/me` | `authenticateAllowPasswordChange` | Restore session & fetch authenticated employee profile |
| `POST` | `/api/v1/auth/logout` | `authenticateAllowPasswordChange` | Revoke current JWT (`revoked_tokens.jti`) |
| `POST` | `/api/v1/auth/change-password` | `authenticateAllowPasswordChange` | Replace temporary password (2 fields, no current password) or standard password change |

## 4. Mobile Architecture

| File | Responsibility |
|---|---|
| `mobile/src/features/auth/types/auth.types.ts` | `AuthUser`, `AuthStatus`, request/response types, `AuthDisplayError` |
| `mobile/src/services/authService.ts` | `login`, `me`, `logout`, `changePassword` API methods via `apiClient` |
| `mobile/src/services/tokenStorage.ts` | `expo-secure-store` persistence for JWT and device ID |
| `mobile/src/utils/deviceId.ts` | `getOrCreateDeviceId()` persistent per-install device ID (separate from FCM token) |
| `mobile/src/utils/authErrorMessages.ts` | Maps backend/network error codes to user-friendly `{ title, message }` |
| `mobile/src/store/authStore.ts` | Zustand store (`status`, `user`, `isSubmitting`, `error`, actions + global `401` handler) |
| `mobile/src/features/auth/components/WorkSphereLogoMark.tsx` | Reusable geometric WorkSphere emblem |
| `mobile/src/features/auth/screens/SplashScreen.tsx` | Midnight-navy animated splash shown during session restoration |
| `mobile/src/features/auth/screens/LoginScreen.tsx` | Employee login UI (work email, password show/hide, inline error box, device badge) |
| `mobile/src/features/auth/screens/ChangePasswordScreen.tsx` | First-login forced password update (only New Password + Confirm New Password) |
| `mobile/src/navigation/RootNavigator.tsx` | Protected navigation switching automatically on `useAuthStore` `status` |
| `mobile/src/features/profile/screens/ProfileScreen.tsx` | Displays authenticated employee info and wires `Log out` |

## 5. Authentication State Machine & Protected Navigation

`useAuthStore` tracks `status` and `RootNavigator` renders accordingly:

| `status` | Rendered Navigator / Screen | Trigger |
|---|---|---|
| `hydrating` | `SplashScreen` | App launch while checking `SecureStore` + `GET /auth/me` |
| `unauthenticated` | `AuthNavigator` (`LoginScreen`) | No saved token, invalid/expired/revoked session, or logout |
| `password_change_required` | `ChangePasswordScreen` | Login or `/auth/me` returns `must_change_password: true` |
| `authenticated` | `MainTabNavigator`, `Notifications`, `AnnouncementDetails` | Valid employee session with permanent password set |

### Session Restoration Flow
1. On app mount, `RootNavigator` calls `restoreSession()`.
2. `SplashScreen` displays with `"Checking saved login..."` (no navigation flicker).
3. Reads JWT from `expo-secure-store`.
4. If no token exists → switches to `unauthenticated` (`LoginScreen`).
5. If a token exists → calls `GET /api/v1/auth/me` (Bearer token attached automatically by `apiClient`).
6. Verifies `user.role === "employee"` and `user.is_active === true`.
7. Routes to `password_change_required` if `must_change_password === true`, otherwise `authenticated`.
8. On any failure (expired, revoked, invalid token) → clears `SecureStore` token and switches to `unauthenticated`.

### Global 401 Handling
`authStore.ts` registers `setUnauthorizedHandler` on `apiClient`. When an authenticated request receives `401`, the local token is cleared and the user is returned to `LoginScreen` with a friendly `"Session expired"` message.

## 6. Device Registration and Binding

- `getOrCreateDeviceId()` (`mobile/src/utils/deviceId.ts`) uses **`expo-application`** (no random concatenation on mobile):
  - **Android:** `ws-android-${Application.getAndroidId()}` — deterministic and survives uninstall, reinstall, and Clear Data.
  - **iOS:** `ws-ios-${await Application.getIosIdForVendorAsync()}` cached in `expo-secure-store` (Keychain persists across reinstalls).
- Sent as `device_id` during `POST /api/v1/auth/login`.
- Kept strictly separate from the Firebase Cloud Messaging (FCM) push token.
- First employee login binds the device in `users.device_id`.
- Logging in from a different device returns `403 DEVICE_MISMATCH`, displayed as **"Unregistered phone — This account is linked to another device. Ask your manager to reset your registered phone."**

## 7. Error Handling Mapping

| Backend / Client Code | User-Facing Title |
|---|---|
| `INVALID_CREDENTIALS` | Incorrect email or password |
| `ACCOUNT_INACTIVE` | Account deactivated |
| `MOBILE_ROLE_NOT_ALLOWED` | Use the web dashboard |
| `DEVICE_MISMATCH` | Unregistered phone |
| `DEVICE_ID_REQUIRED` | Device verification failed |
| `PASSWORD_CHANGE_REQUIRED` | Password update required |
| `SAME_AS_TEMPORARY_PASSWORD` | Choose a different password |
| `TOKEN_EXPIRED` / `TOKEN_REVOKED` / `TOKEN_INVALID` / `TOKEN_MISSING` | Session expired |
| `NETWORK_ERROR` | Unable to connect |
| `REQUEST_TIMEOUT` | Connection timed out |
| `429` | Too many attempts |
| `5xx` | Server unavailable |

## 9. Forgot Password & Dual-Mode Change Password

### Backend Endpoints Added (Zero Schema Changes)
- **`POST /api/v1/auth/forgot-password`** (rate-limited): Does not leak whether an email exists. Issues a short-lived `15m` signed JWT (`purpose: "password_reset"`) and sends a role-aware email via `emailService` (`nodemailer`):
  - **Employee (mobile):** `${MOBILE_APP_SCHEME}://reset-password?token=<JWT>` (default `worksphere://reset-password?token=<JWT>`)
  - **Admin (web):** `${WEB_APP_URL}/reset-password?token=<JWT>` (default `http://localhost:5173/reset-password?token=<JWT>`)
  - Falls back to console logging (and dev response fields) when SMTP is not yet configured.
- **`POST /api/v1/auth/reset-password`**: Verifies reset JWT, prevents reuse via `revoked_tokens`, enforces strong password rules, rejects reusing current password, updates hash, clears `must_change_password = 0`, and revokes the reset token.

### Mobile Deep Linking
- `mobile/app.json` defines `"scheme": "worksphere"`.
- `RootNavigator.tsx` configures React Navigation `linking` to route `worksphere://reset-password?token=<JWT>` directly to `ChangePasswordScreen` in 2-field reset mode (`authService.resetPassword(token, newPassword)`).

### Required SMTP Environment Variables (`backend/.env`)
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-16-char-app-password
EMAIL_FROM=WorkSphere <your-email@gmail.com>
WEB_APP_URL=http://localhost:5173
MOBILE_APP_SCHEME=worksphere
```

### Strong Password Policy (Backend + Mobile)
- Minimum **8 characters**
- At least **1 uppercase letter** (`A–Z`)
- At least **1 lowercase letter** (`a–z`)
- At least **1 number** (`0–9`)
- At least **1 special character** (`!@#$...`)
- New password cannot match current/temporary password, and must match confirmation.

### Mobile Screens Added / Updated
- **`ForgotPasswordScreen.tsx`:** Styled from `style-referance/forgot_password/screen.png`, linked from `"Forgot password?"` on `LoginScreen`.
- **`ResetLinkSentScreen.tsx`:** Styled from `style-referance/reset_link_sent/screen.png` with **Resend email** and **Back to Sign in**.
- **`ChangePasswordScreen.tsx` (Dual-Mode):**
  - First-login temporary password (`status === "password_change_required"`): **2 fields** (`New password`, `Confirm new password`).
  - Authenticated change (`Profile → Settings → Change Password`): **3 fields** (`Current password`, `New password`, `Confirm new password`), back button, revokes session and prompts re-login.
- **`SettingsScreen.tsx`:** Wired **Change Password** and **Log out**; bottom tab bar hides on `ChangePassword`.

## 8. Verification Results

1. **Backend migration & build:** `004_add_must_change_password.sql` applied; `npm run build` exited `0`.
2. **Mobile TypeScript check:** `cd mobile && npx tsc --noEmit` exited `0` (0 errors).
3. **Backend auth E2E tests** (ephemeral `127.0.0.1` server against `backend/dist/app.js`, temporary employee cleaned up afterward): **15/15 PASSED**:
   1. Admin blocked on mobile login (`403 MOBILE_ROLE_NOT_ALLOWED`)
   2. Admin web login succeeds (`200`)
   3. Newly created employee has `must_change_password: true` (`201`)
   4. Invalid credentials rejected (`401 INVALID_CREDENTIALS`)
   5. Missing `device_id` rejected (`400 DEVICE_ID_REQUIRED`)
   6. First login returns `must_change_password: true` and binds device (`200`)
   7. Normal protected route (`GET /employees/me`) blocked while pending (`403 PASSWORD_CHANGE_REQUIRED`)
   8. `GET /auth/me` allowed while pending (`200`)
   9. Second device rejected (`403 DEVICE_MISMATCH`)
   10. Reusing temporary password rejected (`400 SAME_AS_TEMPORARY_PASSWORD`)
   11. Changing temporary password **without `current_password`** succeeds and returns fresh token (`200`)
   12. Old token revoked after password change (`401 TOKEN_REVOKED`)
   13. New token accesses `GET /employees/me` (`200`)
   14. Logout revokes session token (`200` / `401 TOKEN_REVOKED`)
   15. Inactive employee login rejected (`403 ACCOUNT_INACTIVE`)
