import type {
  AuthUser,
  ChangePasswordRequest,
  ChangePasswordResponse,
  LoginRequest,
  LoginResponse,
} from "../features/auth/types/auth.types";
import type { ApiSuccessResponse } from "../types";
import { apiClient } from "./apiClient";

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

  async logout(token?: string): Promise<ApiSuccessResponse<null>> {
    const response = await apiClient.post<ApiSuccessResponse<null>>(
      "/auth/logout",
      undefined,
      {
        timeout: 4000,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      }
    );
    return response.data;
  },

  async changePassword(
    payload: ChangePasswordRequest
  ): Promise<ApiSuccessResponse<ChangePasswordResponse>> {
    const response = await apiClient.post<
      ApiSuccessResponse<ChangePasswordResponse>
    >("/auth/change-password", payload);
    return response.data;
  },
};
