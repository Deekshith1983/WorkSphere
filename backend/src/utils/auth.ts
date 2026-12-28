import crypto from "crypto";

import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";

import { env } from "../config/env";
import type { UserRole, UserRow } from "../db/types";

export interface SafeUser {
  id: number;
  employee_code: string | null;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  designation: string | null;
  device_id: string | null;
  is_active: boolean;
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

export function sanitizeUser(user: UserRow): SafeUser {
  return {
    id: user.id,
    employee_code: user.employee_code,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    designation: user.designation,
    device_id: user.device_id,
    is_active: user.is_active === 1,
  };
}
