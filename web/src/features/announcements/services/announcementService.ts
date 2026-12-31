import { apiClient } from "../../../services/apiClient";
import type { ApiSuccessResponse } from "../../../types/api";
import type {
  Announcement,
  AnnouncementListParams,
  AnnouncementListResponse,
  CreateAnnouncementPayload,
  CreateAnnouncementResponse,
} from "../types/announcement.types";

export const announcementService = {
  async list(
    params: AnnouncementListParams = {}
  ): Promise<ApiSuccessResponse<AnnouncementListResponse>> {
    const cleanParams: Record<string, string | number> = {};
    if (params.search?.trim()) cleanParams.search = params.search.trim();
    if (params.target_type) cleanParams.target_type = params.target_type;
    if (params.from_date) cleanParams.from_date = params.from_date;
    if (params.to_date) cleanParams.to_date = params.to_date;
    if (params.page) cleanParams.page = params.page;
    if (params.limit) cleanParams.limit = params.limit;

    const response = await apiClient.get<
      ApiSuccessResponse<AnnouncementListResponse>
    >("/announcements", { params: cleanParams });
    return response.data;
  },

  async getById(id: number): Promise<ApiSuccessResponse<Announcement>> {
    const response = await apiClient.get<ApiSuccessResponse<Announcement>>(
      `/announcements/${id}`
    );
    return response.data;
  },

  async create(
    payload: CreateAnnouncementPayload
  ): Promise<ApiSuccessResponse<CreateAnnouncementResponse>> {
    const body: CreateAnnouncementPayload = {
      title: payload.title.trim(),
      body: payload.body.trim(),
      target_type: payload.target_type,
      ...(payload.target_type === "individual"
        ? { target_id: payload.target_id }
        : {}),
    };
    const response = await apiClient.post<
      ApiSuccessResponse<CreateAnnouncementResponse>
    >("/announcements", body);
    return response.data;
  },
};
