import { apiClient } from "../../../services/apiClient";
import type { ApiSuccessResponse } from "../../../types/api";
import type {
  AdminNotification,
  NotificationListParams,
  NotificationListResponse,
} from "../types/notification.types";

function cleanParams(params: NotificationListParams) {
  const result: Record<string, string | number> = {};
  if (params.type?.trim()) result.type = params.type.trim();
  if (params.page) result.page = params.page;
  if (params.limit) result.limit = params.limit;
  return result;
}

export const notificationService = {
  async list(
    params: NotificationListParams = {}
  ): Promise<ApiSuccessResponse<NotificationListResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<NotificationListResponse>
    >("/notifications", { params: cleanParams(params) });
    return response.data;
  },

  async listUnread(
    params: NotificationListParams = {}
  ): Promise<ApiSuccessResponse<NotificationListResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<NotificationListResponse>
    >("/notifications/unread", { params: cleanParams(params) });
    return response.data;
  },

  async getById(id: number): Promise<ApiSuccessResponse<AdminNotification>> {
    const response = await apiClient.get<ApiSuccessResponse<AdminNotification>>(
      `/notifications/${id}`
    );
    return response.data;
  },

  async markAsRead(id: number): Promise<ApiSuccessResponse<AdminNotification>> {
    const response = await apiClient.patch<
      ApiSuccessResponse<AdminNotification>
    >(`/notifications/${id}/read`);
    return response.data;
  },

  async markAllAsRead(): Promise<ApiSuccessResponse<{ updated: number }>> {
    const response = await apiClient.patch<
      ApiSuccessResponse<{ updated: number }>
    >("/notifications/read-all");
    return response.data;
  },
};
