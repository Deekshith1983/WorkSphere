import type { AuthUser } from "../features/auth/types/auth.types";
import type { ApiSuccessResponse } from "../types";
import { apiClient } from "./apiClient";

export interface UpdateMyProfileRequest {
  name?: string;
  phone?: string | null;
}

export interface ProfilePhotoFile {
  uri: string;
  name: string;
  type: string;
}

export interface EmployeeProfileResponse extends AuthUser {
  has_device_registered?: boolean;
}

export const employeeService = {
  async getMe(): Promise<ApiSuccessResponse<EmployeeProfileResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<EmployeeProfileResponse>
    >("/employees/me");
    return response.data;
  },

  async updateMe(
    payload: UpdateMyProfileRequest
  ): Promise<ApiSuccessResponse<EmployeeProfileResponse>> {
    const response = await apiClient.put<
      ApiSuccessResponse<EmployeeProfileResponse>
    >("/employees/me", payload);
    return response.data;
  },

  async uploadProfilePhoto(
    file: ProfilePhotoFile
  ): Promise<ApiSuccessResponse<EmployeeProfileResponse>> {
    const formData = new FormData();
    formData.append("photo", {
      uri: file.uri,
      name: file.name,
      type: file.type,
    } as unknown as Blob);

    const response = await apiClient.post<
      ApiSuccessResponse<EmployeeProfileResponse>
    >("/employees/me/profile-photo", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  async deleteProfilePhoto(): Promise<
    ApiSuccessResponse<EmployeeProfileResponse>
  > {
    const response = await apiClient.delete<
      ApiSuccessResponse<EmployeeProfileResponse>
    >("/employees/me/profile-photo");
    return response.data;
  },
};
