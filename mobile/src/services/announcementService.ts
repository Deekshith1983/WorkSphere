import type { ApiSuccessResponse, PaginationMeta } from "../types";
import { apiClient } from "./apiClient";

export interface AnnouncementItem {
  id: number;
  sent_by: number;
  target_type: "all" | "individual";
  target_id: number | null;
  target_employee_name: string | null;
  title: string;
  body: string;
  created_at: string;
}

export interface AnnouncementListResponse {
  items: AnnouncementItem[];
  pagination: PaginationMeta;
}

export const announcementService = {
  async getMyAnnouncements(
    params: { page?: number; limit?: number } = { page: 1, limit: 3 }
  ): Promise<ApiSuccessResponse<AnnouncementListResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<AnnouncementListResponse>
    >("/announcements/my-announcements", { params });
    return response.data;
  },
};
