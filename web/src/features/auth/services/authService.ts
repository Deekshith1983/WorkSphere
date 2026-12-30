import { apiClient } from "../../../services/apiClient";
import type { ApiSuccessResponse } from "../../../types/api";
import type {
  AuthUser,
  ForgotPasswordResponse,
  LoginRequest,
  LoginResponse,
} from "../types/auth.types";

export const authService = {
  async login(
    payload: LoginRequest
  ): Promise<ApiSuccessResponse<LoginResponse>> {
    const response = await apiClient.post<ApiSuccessResponse<LoginResponse>>(
      "/auth/login",
      payload
    );
    return response.data;
  },

  async me(): Promise<ApiSuccessResponse<AuthUser>> {
    const response = await apiClient.get<ApiSuccessResponse<AuthUser>>(
      "/auth/me"
    );
    return response.data;
  },

  async logout(token?: string | null): Promise<void> {
    await apiClient.post(
      "/auth/logout",
      undefined,
      token
        ? { headers: { Authorization: `Bearer ${token}` } }
        : undefined
    );
  },

  async forgotPassword(
    email: string
  ): Promise<ApiSuccessResponse<ForgotPasswordResponse>> {
    const response = await apiClient.post<
      ApiSuccessResponse<ForgotPasswordResponse>
    >("/auth/forgot-password", { email });
    return response.data;
  },

  async resetPassword(
    token: string,
    newPassword: string
  ): Promise<ApiSuccessResponse<null>> {
    const response = await apiClient.post<ApiSuccessResponse<null>>(
      "/auth/reset-password",
      { token, new_password: newPassword }
    );
    return response.data;
  },
};
