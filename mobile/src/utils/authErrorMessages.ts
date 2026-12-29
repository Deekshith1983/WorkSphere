import type { AuthDisplayError } from "../features/auth/types/auth.types";
import { isApiError } from "../services/apiError";

export function mapAuthError(error: unknown): AuthDisplayError {
  if (isApiError(error)) {
    if (error.isTimeout) {
      return {
        code: error.code,
        title: "Connection timed out",
        message: "The server took too long to respond. Please check your internet connection and try again.",
      };
    }

    if (error.isNetworkError) {
      return {
        code: error.code,
        title: "Unable to connect",
        message: "We couldn't reach the WorkSphere server. Check your Wi-Fi or mobile data and try again.",
      };
    }

    switch (error.code) {
      case "INVALID_CREDENTIALS":
        return {
          code: error.code,
          title: "Incorrect email or password",
          message: "Please check your work email and password and try again.",
        };

      case "ACCOUNT_INACTIVE":
        return {
          code: error.code,
          title: "Account deactivated",
          message: "Your employee account is currently inactive. Contact your manager for access.",
        };

      case "MOBILE_ROLE_NOT_ALLOWED":
        return {
          code: error.code,
          title: "Use the web dashboard",
          message: "Admin accounts cannot sign in on the mobile app. Please use the WorkSphere web dashboard.",
        };

      case "DEVICE_MISMATCH":
        return {
          code: error.code,
          title: "Unregistered phone",
          message: "This account is linked to another device. Ask your manager to reset your registered phone.",
        };

      case "DEVICE_ID_REQUIRED":
        return {
          code: error.code,
          title: "Device verification failed",
          message: "We couldn't verify this device. Please restart the app and try again.",
        };

      case "PASSWORD_CHANGE_REQUIRED":
        return {
          code: error.code,
          title: "Password update required",
          message: "Please set a new password to continue using WorkSphere.",
        };

      case "SAME_AS_TEMPORARY_PASSWORD":
        return {
          code: error.code,
          title: "Choose a different password",
          message: "Your new password must be different from your temporary password.",
        };

      case "TOKEN_EXPIRED":
      case "TOKEN_REVOKED":
      case "TOKEN_INVALID":
      case "TOKEN_MISSING":
        return {
          code: error.code,
          title: "Session expired",
          message: "Your session is no longer valid. Please sign in again.",
        };

      case "VALIDATION_ERROR":
        return {
          code: error.code,
          title: "Check your details",
          message:
            error.details?.[0]?.message ??
            error.message ??
            "Please review the entered fields and try again.",
        };

      default:
        if (error.statusCode === 429) {
          return {
            code: error.code,
            title: "Too many attempts",
            message: "You've made too many login attempts. Please wait a few minutes and try again.",
          };
        }

        if (error.statusCode >= 500) {
          return {
            code: error.code,
            title: "Server unavailable",
            message: "WorkSphere is temporarily unavailable. Please try again shortly.",
          };
        }

        return {
          code: error.code,
          title: "Sign-in failed",
          message: error.message || "Something went wrong. Please try again.",
        };
    }
  }

  return {
    code: "UNKNOWN_ERROR",
    title: "Something went wrong",
    message: "An unexpected error occurred. Please try again.",
  };
}
