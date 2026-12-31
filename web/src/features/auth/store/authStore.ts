import { create } from "zustand";

import {
  setTokenProvider,
  setUnauthorizedHandler,
} from "../../../services/apiClient";
import { isApiError } from "../../../services/apiError";
import { queryClient } from "../../../services/queryClient";
import { authService } from "../services/authService";
import { tokenStorage } from "../services/tokenStorage";
import type { AuthStatus, AuthUser } from "../types/auth.types";

interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  isSubmitting: boolean;
  error: string | null;

  initializeSession: () => Promise<void>;
  login: (
    email: string,
    password: string,
    rememberMe: boolean
  ) => Promise<boolean>;
  logout: () => Promise<void>;
  updateUser: (user: AuthUser) => void;
  clearError: () => void;
  handleUnauthorized: (message?: string) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  status: "initializing",
  user: null,
  isSubmitting: false,
  error: null,

  initializeSession: async () => {
    const token = tokenStorage.get();
    if (!token) {
      set({ status: "unauthenticated", user: null, error: null });
      return;
    }

    try {
      const res = await authService.me();
      const user = res.data;

      if (user.role !== "admin" || !user.is_active) {
        tokenStorage.clear();
        queryClient.clear();
        set({
          status: "unauthenticated",
          user: null,
          error:
            user.role !== "admin"
              ? "Access denied. Only Admin accounts can use the web dashboard."
              : "Your Admin account is currently inactive.",
        });
        return;
      }

      set({ status: "authenticated", user, error: null });
    } catch {
      tokenStorage.clear();
      queryClient.clear();
      set({ status: "unauthenticated", user: null, error: null });
    }
  },

  login: async (email, password, rememberMe) => {
    set({ isSubmitting: true, error: null });
    try {
      const res = await authService.login({
        email: email.trim().toLowerCase(),
        password,
        client: "web",
      });

      const { access_token, user } = res.data;

      if (user.role !== "admin") {
        set({
          isSubmitting: false,
          status: "unauthenticated",
          user: null,
          error:
            "Employee accounts cannot sign in here. Please use the WorkSphere mobile app.",
        });
        return false;
      }

      if (!user.is_active) {
        set({
          isSubmitting: false,
          status: "unauthenticated",
          user: null,
          error: "This Admin account is currently inactive.",
        });
        return false;
      }

      tokenStorage.set(access_token, rememberMe);
      set({
        isSubmitting: false,
        status: "authenticated",
        user,
        error: null,
      });
      return true;
    } catch (err) {
      set({
        isSubmitting: false,
        status: "unauthenticated",
        error: isApiError(err)
          ? err.message
          : "Unable to sign in. Please try again.",
      });
      return false;
    }
  },

  logout: async () => {
    const token = tokenStorage.get();
    tokenStorage.clear();
    queryClient.clear();

    set({
      status: "unauthenticated",
      user: null,
      isSubmitting: false,
      error: null,
    });

    if (token) {
      try {
        await authService.logout(token);
      } catch {
        // Best-effort revocation; local session is already cleared
      }
    }
  },

  updateUser: (user) => set({ user }),

  clearError: () => set({ error: null }),

  handleUnauthorized: (message) => {
    if (get().status === "unauthenticated") {
      return;
    }
    tokenStorage.clear();
    queryClient.clear();
    set({
      status: "unauthenticated",
      user: null,
      isSubmitting: false,
      error: message ?? "Your session has expired. Please sign in again.",
    });
  },
}));

setTokenProvider(() => tokenStorage.get());
setUnauthorizedHandler((err) => {
  useAuthStore.getState().handleUnauthorized(err.message);
});
