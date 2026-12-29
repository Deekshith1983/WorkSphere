import type { ApiSuccessResponse, PaginationMeta } from "../types";
import { apiClient } from "./apiClient";
import { uploadMultipart, type UploadFileInput } from "./uploadService";

export type IssueStatus =
  | "reported"
  | "assigned"
  | "in_progress"
  | "completed"
  | "resolved"
  | "closed";

export interface IssueAttachmentItem {
  id: number;
  issue_id: number;
  file_path: string;
  uploaded_at: string;
  url: string;
}

export interface LinkedTaskSummary {
  id: number;
  title: string;
  status: string;
  due_at: string;
}

export interface IssueItem {
  id: number;
  reported_by: number;
  assigned_to: number | null;
  title: string;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  status: IssueStatus;
  due_at: string | null;
  created_at: string;
  linked_task_id: number | null;
}

export interface IssueDetailsResponse extends IssueItem {
  reporter_name: string | null;
  attachments: IssueAttachmentItem[];
  linked_task: LinkedTaskSummary | null;
}

export interface CreateIssuePayload {
  title: string;
  description?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface IssueListResponse {
  items: IssueItem[];
  pagination: PaginationMeta;
}

export interface IssueListParams {
  status?: IssueStatus;
  page?: number;
  limit?: number;
}

export const issueService = {
  async reportIssue(
    payload: CreateIssuePayload
  ): Promise<ApiSuccessResponse<IssueItem>> {
    const response = await apiClient.post<ApiSuccessResponse<IssueItem>>(
      "/issues",
      payload
    );
    return response.data;
  },

  async getMyIssues(
    params: IssueListParams = { page: 1, limit: 100 }
  ): Promise<ApiSuccessResponse<IssueListResponse>> {
    const response = await apiClient.get<ApiSuccessResponse<IssueListResponse>>(
      "/issues/my-issues",
      { params }
    );
    return response.data;
  },

  async getAssignedIssues(
    params: IssueListParams = { page: 1, limit: 100 }
  ): Promise<ApiSuccessResponse<IssueListResponse>> {
    const response = await apiClient.get<ApiSuccessResponse<IssueListResponse>>(
      "/issues/assigned",
      { params }
    );
    return response.data;
  },

  async getIssueDetails(
    issueId: number
  ): Promise<ApiSuccessResponse<IssueDetailsResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<IssueDetailsResponse>
    >(`/issues/${issueId}`);
    return response.data;
  },

  async uploadAttachments(
    issueId: number,
    files: UploadFileInput[],
    onProgress?: (percent: number) => void
  ): Promise<ApiSuccessResponse<IssueAttachmentItem[]>> {
    return uploadMultipart<IssueAttachmentItem[]>({
      endpoint: `/issues/${issueId}/attachments`,
      fieldName: "photos",
      files,
      onProgress,
    });
  },
};
