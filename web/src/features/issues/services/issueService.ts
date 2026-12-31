import { apiClient } from "../../../services/apiClient";
import type { ApiSuccessResponse } from "../../../types/api";
import type {
  AssignIssuePayload,
  ConvertIssueToTaskPayload,
  IssueDetailsResponse,
  IssueItem,
  IssueListParams,
  IssueListResponse,
} from "../types/issue.types";

export const issueService = {
  async list(
    params: IssueListParams
  ): Promise<ApiSuccessResponse<IssueListResponse>> {
    const clean: Record<string, string | number> = {};
    if (params.search?.trim()) clean.search = params.search.trim();
    if (params.status) clean.status = params.status;
    if (params.assigned_to) clean.assigned_to = params.assigned_to;
    if (params.reported_by) clean.reported_by = params.reported_by;
    if (params.from_date) clean.from_date = params.from_date;
    if (params.to_date) clean.to_date = params.to_date;
    if (params.page) clean.page = params.page;
    if (params.limit) clean.limit = params.limit;

    const response = await apiClient.get<ApiSuccessResponse<IssueListResponse>>(
      "/issues",
      { params: clean }
    );
    return response.data;
  },

  async getById(id: number): Promise<ApiSuccessResponse<IssueDetailsResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<IssueDetailsResponse>
    >(`/issues/${id}`);
    return response.data;
  },

  async assign(
    id: number,
    payload: AssignIssuePayload
  ): Promise<ApiSuccessResponse<IssueItem>> {
    const response = await apiClient.patch<ApiSuccessResponse<IssueItem>>(
      `/issues/${id}/assign`,
      payload
    );
    return response.data;
  },

  async convertToTask(
    id: number,
    payload: ConvertIssueToTaskPayload
  ): Promise<ApiSuccessResponse<{ issue: IssueItem; task: { id: number } }>> {
    const response = await apiClient.post<
      ApiSuccessResponse<{ issue: IssueItem; task: { id: number } }>
    >(`/issues/${id}/convert-to-task`, payload);
    return response.data;
  },
};
