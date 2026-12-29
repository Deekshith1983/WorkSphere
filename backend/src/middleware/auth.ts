import type { NextFunction, Request, RequestHandler, Response } from "express";
import jwt from "jsonwebtoken";

import type { UserRole } from "../db/types";
import { securityRepository, userRepository } from "../repositories";
import { AppError } from "../utils/appError";
import { sanitizeUser, verifyAccessToken } from "../utils/auth";

/**
 * Authentication middleware:
 * 1. Extracts Bearer token from Authorization header.
 * 2. Verifies JWT signature and expiration.
 * 3. Rejects revoked tokens via revoked_tokens.jti.
 * 4. Confirms the user still exists and is active.
 * 5. Attaches safe user object + token jti to req.
 */
function createAuthMiddleware(allowPasswordChangePending: boolean): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      next(AppError.unauthorized("Missing or invalid Authorization header.", "TOKEN_MISSING"));
      return;
    }

    const token = header.slice("Bearer ".length).trim();
    if (!token) {
      next(AppError.unauthorized("Authentication token is required.", "TOKEN_MISSING"));
      return;
    }

    try {
      const payload = verifyAccessToken(token);

      if (securityRepository.isTokenRevoked(payload.jti)) {
        next(AppError.unauthorized("Token has been revoked. Please log in again.", "TOKEN_REVOKED"));
        return;
      }

      const user = userRepository.findById(payload.sub);
      if (!user) {
        next(AppError.unauthorized("User account no longer exists.", "USER_NOT_FOUND"));
        return;
      }

      if (user.is_active !== 1) {
        next(AppError.forbidden("Account is inactive. Contact the administrator.", "ACCOUNT_INACTIVE"));
        return;
      }

      if (!allowPasswordChangePending && user.must_change_password === 1) {
        next(
          AppError.forbidden(
            "You must change your temporary password before accessing this resource.",
            "PASSWORD_CHANGE_REQUIRED"
          )
        );
        return;
      }

      req.user = sanitizeUser(user);
      req.tokenJti = payload.jti;
      next();
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        next(AppError.unauthorized("Token has expired. Please log in again.", "TOKEN_EXPIRED"));
        return;
      }
      next(AppError.unauthorized("Invalid authentication token.", "TOKEN_INVALID"));
    }
  };
}

export const authenticate: RequestHandler = createAuthMiddleware(false);

/**
 * Auth middleware for endpoints allowed while a temporary password change is pending
 * (/auth/me, /auth/logout, /auth/change-password).
 */
export const authenticateAllowPasswordChange: RequestHandler = createAuthMiddleware(true);

/**
 * Role-based authorization middleware.
 * Must be placed after authenticate().
 */
export function authorizeRoles(...allowedRoles: UserRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(AppError.unauthorized("Authentication required.", "TOKEN_MISSING"));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        AppError.forbidden(
          "You do not have permission to access this resource.",
          "FORBIDDEN"
        )
      );
      return;
    }

    next();
  };
}
