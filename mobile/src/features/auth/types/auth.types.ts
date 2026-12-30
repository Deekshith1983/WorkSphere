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
  device_id: string | null;
  profile_photo_url: string | null;
  must_change_password: boolean;
  is_active: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
  device_id: string;
  client: "mobile";
}

export interface LoginResponse {
  access_token: string;
  token_type: "Bearer";
  expires_in: string;
  must_change_password: boolean;
  user: AuthUser;
}

export interface ChangePasswordRequest {
  current_password?: string;
  new_password: string;
}

export interface ChangePasswordResponse {
  access_token?: string;
  token_type?: "Bearer";
  expires_in?: string;
  user?: AuthUser;
  must_change_password: false;
}

export interface ForgotPasswordResponse {
  email: string;
  expires_in: string;
  reset_token?: string;
}

export type AuthStatus =
  | "hydrating"
  | "unauthenticated"
  | "password_change_required"
  | "authenticated";

export interface AuthDisplayError {
  code: string;
  title: string;
  message: string;
}
