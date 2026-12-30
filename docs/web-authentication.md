# WorkSphere Admin Web — Authentication & Password Reset (Phase 4, Step 5)

> **Date:** 2026-12-30  
> **Reference Screens:** `style-referance/weblogin.html`, `webforgotpassword.html`, `webresetsent.html`, `webchangepassword.html`, `webpasswordchanged.html`

## 1. Backend Auth Strategy
- Single Bearer JWT (`access_token`) with server-side revocation (`revoked_tokens`) on `POST /api/v1/auth/logout`.
- No HTTP-only cookie or refresh-token endpoint exists in the current backend.
- **Keep me signed in (`rememberMe`):**
  - Checked → persisted in `localStorage` (`worksphere_admin_token`).
  - Unchecked → persisted in `sessionStorage` (`worksphere_admin_token`, cleared when tab closes).
  - Always cleared immediately on logout, unauthorized `401`, or non-admin role rejection.

## 2. Role Verification & Route Protection
- `POST /api/v1/auth/login` sends `{ email, password, client: "web" }`.
- Both backend authorization and client-side `authStore` reject non-`admin` and inactive accounts.
- `ProtectedRoute`: waits for `initializeSession()` (`GET /api/v1/auth/me`) before rendering protected routes; redirects unauthenticated users to `/login`.
- `GuestRoute`: redirects already-authenticated Admins from auth pages to `/dashboard`.

## 3. Auth & Recovery Screens (`src/features/auth/pages/`)
| Route | Page | Purpose |
|---|---|---|
| `/login` | `LoginPage` | Admin sign-in with show/hide password, `Keep me signed in`, `Forgot password?` |
| `/forgot-password` | `ForgotPasswordPage` | Calls `POST /api/v1/auth/forgot-password` |
| `/reset-sent` | `ResetLinkSentPage` | 15-minute expiry notice + resend link action |
| `/reset-password?token=...` | `ResetPasswordPage` | 2-field reset form with live 5-rule strength checklist (`POST /api/v1/auth/reset-password`) |
| `/password-changed` | `PasswordChangedPage` | Success screen linking back to `/login` |

## 4. Logout & Cache Cleanup
- `useAuthStore.logout()` immediately clears the token, wipes all TanStack Query cached data (`queryClient.clear()`), transitions to `unauthenticated`, sends best-effort `POST /api/v1/auth/logout`, and redirects to `/login` (`replace: true`).

## 5. Email Reset Link Note
Set `WEB_APP_URL=http://localhost:5173` in `backend/.env` so Admin password-reset emails open the Vite web app's `/reset-password?token=...` route.
