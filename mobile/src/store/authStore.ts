import { create } from "zustand";

import type {
  AuthDisplayError,
  AuthStatus,
  AuthUser,
} from "../features/auth/types/auth.types";
import { clearAuthenticatedImageCache } from "../components/AuthenticatedImage";
import { setUnauthorizedHandler } from "../services/apiClient";
import { authService } from "../services/authService";
import { unregisterPushToken } from "../services/pushNotificationService";
import { tokenStorage } from "../services/tokenStorage";
import { mapAuthError } from "../utils/authErrorMessages";
import { getOrCreateDeviceId } from "../utils/deviceId";
import { useNotificationStore } from "./notificationStore";

interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  isSubmitting: boolean;
  error: AuthDisplayError | null;

  restoreSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<boolean>;
  changeTemporaryPassword: (newPassword: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updateUser: (partial: Partial<AuthUser>) => void;
  clearError: () => void;
  handleUnauthorized: (error?: unknown) => Promise<void>;
}

const MIN_SPLASH_MS = 1200;

export const useAuthStore = create<AuthState>((set, get) => ({
  status: "hydrating",
  user: null,
  isSubmitting: false,
  error: null,

  restoreSession: async () => {
    const startedAt = Date.now();
    set({ status: "hydrating", error: null });

    try {
      const token = await tokenStorage.getAccessToken();
      if (!token) {
        const elapsed = Date.now() - startedAt;
        if (elapsed < MIN_SPLASH_MS) {
          await new Promise((r) => setTimeout(r, MIN_SPLASH_MS - elapsed));
        }
        set({ status: "unauthenticated", user: null });
        return;
      }

      const res = await authService.me();
      const user = res.data;

      // Defensive guard: only employees may use the mobile app
      if (user.role !== "employee" || !user.is_active) {
        await tokenStorage.removeAccessToken();
        set({
          status: "unauthenticated",
          user: null,
          error:
            user.role !== "employee"
              ? {
                  code: "MOBILE_ROLE_NOT_ALLOWED",
                  title: "Use the web dashboard",
                  message:
                    "Admin accounts cannot sign in on the mobile app. Please use the WorkSphere web dashboard.",
                }
              : {
                  code: "ACCOUNT_INACTIVE",
                  title: "Account deactivated",
                  message:
                    "Your employee account is currently inactive. Contact your manager for access.",
                },
        });
        return;
      }

      const elapsed = Date.now() - startedAt;
      if (elapsed < MIN_SPLASH_MS) {
        await new Promise((r) => setTimeout(r, MIN_SPLASH_MS - elapsed));
      }

      set({
        status: user.must_change_password
          ? "password_change_required"
          : "authenticated",
        user,
        error: null,
      });
    } catch {
      // Invalid, expired, or revoked token (or unrecoverable restore failure)
      await tokenStorage.removeAccessToken();
      const elapsed = Date.now() - startedAt;
      if (elapsed < MIN_SPLASH_MS) {
        await new Promise((r) => setTimeout(r, MIN_SPLASH_MS - elapsed));
      }
      set({ status: "unauthenticated", user: null, error: null });
    }
  },

  login: async (email: string, password: string) => {
    set({ isSubmitting: true, error: null });

    try {
      const deviceId = await getOrCreateDeviceId();
      const res = await authService.login({
        email: email.trim().toLowerCase(),
        password,
        device_id: deviceId,
        client: "mobile",
      });

      const { access_token, user, must_change_password } = res.data;

      // Defensive client-side check in addition to backend enforcement
      if (user.role !== "employee") {
        set({
          isSubmitting: false,
          status: "unauthenticated",
          user: null,
          error: {
            code: "MOBILE_ROLE_NOT_ALLOWED",
            title: "Use the web dashboard",
            message:
              "Admin accounts cannot sign in on the mobile app. Please use the WorkSphere web dashboard.",
          },
        });
        return false;
      }

      await tokenStorage.setAccessToken(access_token);

      set({
        isSubmitting: false,
        user,
        status: must_change_password
          ? "password_change_required"
          : "authenticated",
        error: null,
      });
      return true;
    } catch (err) {
      set({
        isSubmitting: false,
        status: "unauthenticated",
        error: mapAuthError(err),
      });
      return false;
    }
  },

  changeTemporaryPassword: async (newPassword: string) => {
    set({ isSubmitting: true, error: null });

    try {
      const res = await authService.changePassword({
        new_password: newPassword,
      });

      const { access_token, user } = res.data;

      if (access_token) {
        await tokenStorage.setAccessToken(access_token);
      }

      const currentUser = get().user;
      const updatedUser = user ?? (currentUser ? { ...currentUser, must_change_password: false } : null);

      set({
        isSubmitting: false,
        user: updatedUser,
        status: "authenticated",
        error: null,
      });
      return true;
    } catch (err) {
      set({
        isSubmitting: false,
        error: mapAuthError(err),
      });
      return false;
    }
  },

  logout: async () => {
    const token = await tokenStorage.getAccessToken();
    await unregisterPushToken(token ?? undefined);
    await tokenStorage.removeAccessToken();
    useNotificationStore.getState().clear();
    clearAuthenticatedImageCache();

    // Immediately return to Auth so logout never feels stuck even when offline
    set({
      isSubmitting: false,
      user: null,
      status: "unauthenticated",
      error: null,
    });

    // Best-effort backend session revocation using the captured token
    if (token) {
      authService.logout(token).catch(() => {
        // Token may already be expired/revoked or backend temporarily unreachable
      });
    }
  },

  updateUser: (partial) =>
    set((state) => ({
      user: state.user ? { ...state.user, ...partial } : null,
    })),

  clearError: () => set({ error: null }),

  handleUnauthorized: async (error?: unknown) => {
    const { status } = get();
    // Ignore 401s thrown during login/password screens themselves (handled inline)
    if (status === "unauthenticated") {
      return;
    }
    await tokenStorage.removeAccessToken();
    useNotificationStore.getState().clear();
    clearAuthenticatedImageCache();
    set({
      user: null,
      status: "unauthenticated",
      isSubmitting: false,
      error: error
        ? mapAuthError(error)
        : {
            code: "TOKEN_EXPIRED",
            title: "Session expired",
            message: "Your session has expired. Please sign in again.",
          },
    });
  },
}));

// Register the single global 401 handler on apiClient
setUnauthorizedHandler((apiError) => {
  void useAuthStore.getState().handleUnauthorized(apiError);
});
