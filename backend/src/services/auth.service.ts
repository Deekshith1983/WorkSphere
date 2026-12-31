import jwt from "jsonwebtoken";

import { env } from "../config/env";
import { emailService } from "./email.service";
import { securityRepository, userRepository } from "../repositories";
import { AppError } from "../utils/appError";
import {
  hashPassword,
  sanitizeUser,
  signAccessToken,
  signPasswordResetToken,
  verifyPassword,
  verifyPasswordResetToken,
  type SafeUser,
} from "../utils/auth";
import type {
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  ResetPasswordInput,
  UpdateMeInput,
} from "../validators/auth.validator";

export interface LoginResult {
  access_token: string;
  token_type: "Bearer";
  expires_in: string;
  must_change_password: boolean;
  user: SafeUser;
}

export interface ChangePasswordResult {
  access_token?: string;
  token_type?: "Bearer";
  expires_in?: string;
  user?: SafeUser;
  must_change_password: false;
}

export const authService = {
  async login(input: LoginInput): Promise<LoginResult> {
    const user = userRepository.findByEmail(input.email);

    // Avoid leaking whether the email exists
    if (!user) {
      throw AppError.unauthorized("Invalid email or password.", "INVALID_CREDENTIALS");
    }

    const passwordValid = await verifyPassword(input.password, user.password_hash);
    if (!passwordValid) {
      throw AppError.unauthorized("Invalid email or password.", "INVALID_CREDENTIALS");
    }

    if (input.client === "mobile" && user.role !== "employee") {
      throw AppError.forbidden(
        "Admin accounts must sign in through the WorkSphere web dashboard.",
        "MOBILE_ROLE_NOT_ALLOWED"
      );
    }

    if (user.is_active !== 1) {
      throw AppError.forbidden(
        "Account is inactive. Contact the administrator.",
        "ACCOUNT_INACTIVE"
      );
    }

    // Enforce 2-day first-login window for temporary passwords
    if (
      user.must_change_password === 1 &&
      user.temp_password_expires_at &&
      new Date(user.temp_password_expires_at).getTime() < Date.now()
    ) {
      throw AppError.forbidden(
        "Your temporary password has expired (2-day first-login limit). Please contact your administrator for a password reset.",
        "TEMP_PASSWORD_EXPIRED"
      );
    }

    // Employee single-device binding check
    if (user.role === "employee") {
      const incomingDeviceId = input.device_id?.trim();
      if (!incomingDeviceId) {
        throw AppError.badRequest(
          "Device ID is required for employee login.",
          "DEVICE_ID_REQUIRED"
        );
      }

      if (!user.device_id) {
        // First login (or login after admin device reset): bind this device
        userRepository.updateById(user.id, { device_id: incomingDeviceId });
        user.device_id = incomingDeviceId;
      } else if (user.device_id !== incomingDeviceId) {
        throw AppError.forbidden(
          "This account is already registered on another device. Contact the administrator to reset your device.",
          "DEVICE_MISMATCH"
        );
      }
    }

    const { token, expiresIn } = signAccessToken({ id: user.id, role: user.role });

    return {
      access_token: token,
      token_type: "Bearer",
      expires_in: expiresIn,
      must_change_password: user.must_change_password === 1,
      user: sanitizeUser(user),
    };
  },

  logout(jti: string | undefined): void {
    if (!jti) {
      return;
    }
    if (!securityRepository.isTokenRevoked(jti)) {
      securityRepository.revokeToken(jti);
    }
  },

  getProfile(userId: number): SafeUser {
    const user = userRepository.findById(userId);
    if (!user) {
      throw AppError.notFound("User account not found.", "USER_NOT_FOUND");
    }
    return sanitizeUser(user);
  },

  updateProfile(userId: number, input: UpdateMeInput): SafeUser {
    const user = userRepository.findById(userId);
    if (!user) {
      throw AppError.notFound("User account not found.", "USER_NOT_FOUND");
    }

    const updates: { name?: string; phone?: string | null } = {};
    if (input.name !== undefined) updates.name = input.name;
    if (input.phone !== undefined) updates.phone = input.phone;

    userRepository.updateById(userId, updates);
    const updated = userRepository.findById(userId)!;
    return sanitizeUser(updated);
  },

  async changePassword(
    userId: number,
    jti: string | undefined,
    input: ChangePasswordInput
  ): Promise<ChangePasswordResult> {
    const user = userRepository.findById(userId);
    if (!user) {
      throw AppError.notFound("User account not found.", "USER_NOT_FOUND");
    }

    const isForcedChange = user.must_change_password === 1;

    if (isForcedChange) {
      // First-login temporary password change: do not require current_password,
      // but prevent reusing the temporary password as the new password.
      const reusesTemp = await verifyPassword(
        input.new_password,
        user.password_hash
      );
      if (reusesTemp) {
        throw AppError.badRequest(
          "New password must be different from your temporary password.",
          "SAME_AS_TEMPORARY_PASSWORD"
        );
      }
    } else {
      if (!input.current_password) {
        throw AppError.badRequest(
          "Current password is required.",
          "CURRENT_PASSWORD_REQUIRED"
        );
      }
      const matches = await verifyPassword(
        input.current_password,
        user.password_hash
      );
      if (!matches) {
        throw AppError.unauthorized(
          "Current password is incorrect.",
          "INVALID_CURRENT_PASSWORD"
        );
      }
      if (input.current_password === input.new_password) {
        throw AppError.badRequest(
          "New password must be different from current password.",
          "SAME_AS_CURRENT_PASSWORD"
        );
      }
    }

    const newHash = await hashPassword(input.new_password);
    userRepository.updateById(user.id, {
      password_hash: newHash,
      must_change_password: 0,
      temp_password_expires_at: null,
    });

    // Always revoke the old access token
    if (jti && !securityRepository.isTokenRevoked(jti)) {
      securityRepository.revokeToken(jti);
    }

    if (isForcedChange) {
      const updatedUser = userRepository.findById(user.id)!;
      const { token, expiresIn } = signAccessToken({
        id: updatedUser.id,
        role: updatedUser.role,
      });
      return {
        access_token: token,
        token_type: "Bearer",
        expires_in: expiresIn,
        user: sanitizeUser(updatedUser),
        must_change_password: false,
      };
    }

    return { must_change_password: false };
  },

  async forgotPassword(input: ForgotPasswordInput): Promise<{
    email: string;
    expires_in: string;
    email_sent?: boolean;
    reset_token?: string;
    reset_link?: string;
  }> {
    const user = userRepository.findByEmail(input.email);
    const expiresIn = "15m";

    // Never leak whether an email exists in the system
    if (!user || user.is_active !== 1) {
      return { email: input.email, expires_in: expiresIn };
    }

    const { token } = signPasswordResetToken(user.id);
    const delivery = await emailService.sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      role: user.role,
      token,
      expiresIn,
    });

    if (env.NODE_ENV !== "production") {
      return {
        email: user.email,
        expires_in: expiresIn,
        email_sent: delivery.sent,
        reset_token: token,
        reset_link: delivery.resetLink,
      };
    }

    return { email: user.email, expires_in: expiresIn };
  },

  async resetPassword(input: ResetPasswordInput): Promise<void> {
    let payload;
    try {
      payload = verifyPasswordResetToken(input.token);
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw AppError.unauthorized(
          "Reset link has expired. Please request a new one.",
          "RESET_TOKEN_EXPIRED"
        );
      }
      throw AppError.unauthorized(
        "Invalid or malformed reset link.",
        "RESET_TOKEN_INVALID"
      );
    }

    if (securityRepository.isTokenRevoked(payload.jti)) {
      throw AppError.unauthorized(
        "This reset link has already been used. Please request a new one.",
        "RESET_TOKEN_USED"
      );
    }

    const user = userRepository.findById(payload.sub);
    if (!user || user.is_active !== 1) {
      throw AppError.notFound("Account not found or inactive.", "USER_NOT_FOUND");
    }

    const reusesCurrent = await verifyPassword(
      input.new_password,
      user.password_hash
    );
    if (reusesCurrent) {
      throw AppError.badRequest(
        "New password must be different from your current password.",
        "SAME_AS_CURRENT_PASSWORD"
      );
    }

    const newHash = await hashPassword(input.new_password);
    userRepository.updateById(user.id, {
      password_hash: newHash,
      must_change_password: 0,
      temp_password_expires_at: null,
    });

    securityRepository.revokeToken(payload.jti);
  },
};
