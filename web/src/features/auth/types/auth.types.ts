export type UserRole = "admin" | "employee";

export interface AuthUser {
  id: number;
  employee_code: string | null;
  name: string;
  initials: string;
  email: string;
  phone: string | null;
  role: UserRole;
  designation: string | null;
  profile_photo_url: string | null;
  must_change_password: boolean;
  is_active: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
  client: "web";
}

export interface LoginResponse {
  access_token: string;
  token_type: "Bearer";
  expires_in: string;
  must_change_password: boolean;
  user: AuthUser;
}

export interface ForgotPasswordResponse {
  email: string;
  expires_in: string;
}

export type AuthStatus = "initializing" | "authenticated" | "unauthenticated";
