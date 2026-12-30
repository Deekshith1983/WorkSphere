import type { ApiSuccessResponse, PaginationMeta } from "../types";
import { apiClient } from "./apiClient";

export interface NotificationItem {
  id: number;
  user_id: number;
  announcement_id: number | null;
  type: string;
  title: string;
  body: string;
  related_id: number | null;
  is_read: boolean;
  created_at: string;
}

export interface NotificationListResponse {
  items: NotificationItem[];
  unread_count: number;
  pagination: PaginationMeta;
}

export const notificationService = {
  async list(
    params: { page?: number; limit?: number; type?: string } = {
      page: 1,
      limit: 50,
    }
  ): Promise<ApiSuccessResponse<NotificationListResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<NotificationListResponse>
    >("/notifications", { params });
    return response.data;
  },

  async listUnread(
    params: { page?: number; limit?: number } = { page: 1, limit: 20 }
  ): Promise<ApiSuccessResponse<NotificationListResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<NotificationListResponse>
    >("/notifications/unread", { params });
    return response.data;
  },

  async getById(id: number): Promise<ApiSuccessResponse<NotificationItem>> {
    const response = await apiClient.get<ApiSuccessResponse<NotificationItem>>(
      `/notifications/${id}`
    );
    return response.data;
  },

  async markAsRead(id: number): Promise<ApiSuccessResponse<NotificationItem>> {
    const response = await apiClient.patch<ApiSuccessResponse<NotificationItem>>(
      `/notifications/${id}/read`
    );
    return response.data;
  },

  async markAllAsRead(): Promise<
    ApiSuccessResponse<{ updated_count: number; unread_count: number }>
  > {
    const response = await apiClient.patch<
      ApiSuccessResponse<{ updated_count: number; unread_count: number }>
    >("/notifications/read-all");
    return response.data;
  },

  async registerDeviceToken(
    fcmToken: string
  ): Promise<ApiSuccessResponse<{ fcm_token: string }>> {
    const response = await apiClient.post<
      ApiSuccessResponse<{ fcm_token: string }>
    >("/notifications/device-token", { fcm_token: fcmToken });
    return response.data;
  },

  async removeDeviceToken(
    fcmToken: string,
    accessToken?: string
  ): Promise<ApiSuccessResponse<null>> {
    const response = await apiClient.delete<ApiSuccessResponse<null>>(
      "/notifications/device-token",
      {
        data: { fcm_token: fcmToken },
        timeout: 4000,
        headers: accessToken
          ? { Authorization: `Bearer ${accessToken}` }
          : undefined,
      }
    );
    return response.data;
  },
};
