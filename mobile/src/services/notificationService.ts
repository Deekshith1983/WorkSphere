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
    params: { page?: number; limit?: number } = { page: 1, limit: 5 }
  ): Promise<ApiSuccessResponse<NotificationListResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<NotificationListResponse>
    >("/notifications", { params });
    return response.data;
  },

  async listUnread(
    params: { page?: number; limit?: number } = { page: 1, limit: 5 }
  ): Promise<ApiSuccessResponse<NotificationListResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<NotificationListResponse>
    >("/notifications/unread", { params });
    return response.data;
  },
};
