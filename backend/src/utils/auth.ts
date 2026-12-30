import crypto from "crypto";

import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";

import { env } from "../config/env";
import type { UserRole, UserRow } from "../db/types";

export interface SafeUser {
  id: number;
  employee_code: string | null;
  name: string;
  initials: string;
  email: string;
  phone: string | null;
  role: UserRole;
  designation: string | null;
  device_id: string | null;
  profile_photo_url: string | null;
  must_change_password: boolean;
  is_active: boolean;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export interface AccessTokenPayload {
  sub: number;
  role: UserRole;
  jti: string;
  iat?: number;
  exp?: number;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signAccessToken(user: Pick<UserRow, "id" | "role">): {
  token: string;
  jti: string;
  expiresIn: string;
} {
  const jti = crypto.randomUUID();
  const payload: Omit<AccessTokenPayload, "iat" | "exp"> = {
    sub: user.id,
    role: user.role,
    jti,
  };
  const token = jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  });

  return { token, jti, expiresIn: env.JWT_EXPIRES_IN };
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (typeof decoded !== "object" || decoded === null) {
    throw new Error("Invalid token payload");
  }
  const { sub, role, jti, iat, exp } = decoded as Record<string, unknown>;
  if (
    typeof sub !== "number" ||
    (role !== "admin" && role !== "employee") ||
    typeof jti !== "string"
  ) {
    throw new Error("Invalid token claims");
  }
  return {
    sub,
    role,
    jti,
    iat: typeof iat === "number" ? iat : undefined,
    exp: typeof exp === "number" ? exp : undefined,
  };
}

export interface ResetTokenPayload {
  sub: number;
  purpose: "password_reset";
  jti: string;
  iat?: number;
  exp?: number;
}

export function signPasswordResetToken(userId: number): {
  token: string;
  jti: string;
  expiresIn: string;
} {
  const jti = crypto.randomUUID();
  const expiresIn = "15m";
  const token = jwt.sign(
    { sub: userId, purpose: "password_reset", jti },
    env.JWT_SECRET,
    { expiresIn }
  );
  return { token, jti, expiresIn };
}

export function verifyPasswordResetToken(token: string): ResetTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (typeof decoded !== "object" || decoded === null) {
    throw new Error("Invalid reset token payload");
  }
  const { sub, purpose, jti, iat, exp } = decoded as Record<string, unknown>;
  if (
    typeof sub !== "number" ||
    purpose !== "password_reset" ||
    typeof jti !== "string"
  ) {
    throw new Error("Invalid reset token claims");
  }
  return {
    sub,
    purpose: "password_reset",
    jti,
    iat: typeof iat === "number" ? iat : undefined,
    exp: typeof exp === "number" ? exp : undefined,
  };
}

export function sanitizeUser(user: UserRow): SafeUser {
  return {
    id: user.id,
    employee_code: user.employee_code,
    name: user.name,
    initials: getInitials(user.name),
    email: user.email,
    phone: user.phone,
    role: user.role,
    designation: user.designation,
    device_id: user.device_id,
    profile_photo_url: user.profile_photo_path
      ? `/api/v1/files/profile-photo/${user.id}`
      : null,
    must_change_password: user.must_change_password === 1,
    is_active: user.is_active === 1,
  };
}
