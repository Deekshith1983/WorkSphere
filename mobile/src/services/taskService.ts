import type { ApiSuccessResponse, PaginationMeta } from "../types";
import { apiClient } from "./apiClient";
import { uploadMultipart, type UploadFileInput } from "./uploadService";

export type TaskPriority = "High" | "Medium" | "Low";
export type TaskStatus =
  | "assigned"
  | "accepted"
  | "rejected"
  | "in_progress"
  | "submitted"
  | "approved";

export interface OriginalIssueSummary {
  id: number;
  title: string;
  status: string;
}

export interface OriginalIssueDetails extends OriginalIssueSummary {
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
  attachments: Array<{
    id: number;
    issue_id: number;
    file_path: string;
    uploaded_at: string;
    url: string;
  }>;
}

export interface MyTaskItem {
  id: number;
  item_type: "task" | "issue";
  origin?: "task" | "issue";
  original_issue?: OriginalIssueSummary | null;
  title: string;
  description: string | null;
  assigned_to: number | null;
  created_by?: number;
  priority?: TaskPriority;
  start_date?: string;
  due_at: string | null;
  status: string;
  is_overdue: boolean;
  rejection_status?: "none" | "pending" | "approved" | "denied";
  latitude?: number | null;
  longitude?: number | null;
  radius_m?: number | null;
  issue_id?: number | null;
  created_at?: string;
}

export interface TaskUpdateItem {
  id: number;
  task_id: number;
  user_id: number;
  status: string;
  note: string | null;
  created_at: string;
}

export interface TaskAttachmentItem {
  id: number;
  task_id: number;
  file_path: string;
  uploaded_at: string;
  url: string;
}

export interface RejectionSummary {
  month: string;
  approved_this_month: number;
  max_per_month: number;
  limit_reached: boolean;
  can_request: boolean;
  latest_request: {
    reason: string | null;
    created_at: string;
  } | null;
  latest_decision: {
    status: "rejection_approved" | "rejection_denied";
    note: string | null;
    created_at: string;
  } | null;
}

export interface TaskDetailsResponse {
  id: number;
  origin?: "task" | "issue";
  original_issue?: OriginalIssueDetails | null;
  title: string;
  description: string | null;
  assigned_to: number | null;
  created_by: number;
  priority: TaskPriority;
  start_date: string;
  due_at: string;
  status: TaskStatus;
  latitude: number | null;
  longitude: number | null;
  radius_m: number | null;
  issue_id: number | null;
  is_overdue: boolean;
  rejection_status: "none" | "pending" | "approved" | "denied";
  updates: TaskUpdateItem[];
  attachments: TaskAttachmentItem[];
  rejection_summary?: RejectionSummary;
}

export interface MyTasksResponse {
  items: MyTaskItem[];
  pagination: PaginationMeta;
}

export interface MyTasksParams {
  page?: number;
  limit?: number;
  status?: string;
  priority?: TaskPriority;
  overdue?: boolean;
}

export const taskService = {
  async getMyTasks(
    params: MyTasksParams = { page: 1, limit: 100 }
  ): Promise<ApiSuccessResponse<MyTasksResponse>> {
    const response = await apiClient.get<ApiSuccessResponse<MyTasksResponse>>(
      "/tasks/my-tasks",
      { params }
    );
    return response.data;
  },

  async getTaskDetails(
    taskId: number
  ): Promise<ApiSuccessResponse<TaskDetailsResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<TaskDetailsResponse>
    >(`/tasks/${taskId}`);
    return response.data;
  },

  async getTaskUpdates(
    taskId: number
  ): Promise<ApiSuccessResponse<TaskUpdateItem[]>> {
    const response = await apiClient.get<ApiSuccessResponse<TaskUpdateItem[]>>(
      `/tasks/${taskId}/updates`
    );
    return response.data;
  },

  async acceptTask(
    taskId: number
  ): Promise<ApiSuccessResponse<Omit<TaskDetailsResponse, "updates" | "attachments">>> {
    const response = await apiClient.patch<
      ApiSuccessResponse<Omit<TaskDetailsResponse, "updates" | "attachments">>
    >(`/tasks/${taskId}/accept`);
    return response.data;
  },

  async startTask(
    taskId: number
  ): Promise<ApiSuccessResponse<Omit<TaskDetailsResponse, "updates" | "attachments">>> {
    const response = await apiClient.patch<
      ApiSuccessResponse<Omit<TaskDetailsResponse, "updates" | "attachments">>
    >(`/tasks/${taskId}/start`);
    return response.data;
  },

  async requestRejection(
    taskId: number,
    reason: string
  ): Promise<ApiSuccessResponse<Omit<TaskDetailsResponse, "updates" | "attachments">>> {
    const response = await apiClient.post<
      ApiSuccessResponse<Omit<TaskDetailsResponse, "updates" | "attachments">>
    >(`/tasks/${taskId}/rejection-request`, { reason: reason.trim() });
    return response.data;
  },

  async addProgressUpdate(
    taskId: number,
    note: string
  ): Promise<ApiSuccessResponse<TaskUpdateItem[]>> {
    const response = await apiClient.post<ApiSuccessResponse<TaskUpdateItem[]>>(
      `/tasks/${taskId}/updates`,
      { note: note.trim() }
    );
    return response.data;
  },

  async uploadAttachments(
    taskId: number,
    files: UploadFileInput[],
    onProgress?: (percent: number) => void
  ): Promise<ApiSuccessResponse<TaskAttachmentItem[]>> {
    return uploadMultipart<TaskAttachmentItem[]>({
      endpoint: `/tasks/${taskId}/attachments`,
      fieldName: "photos",
      files,
      onProgress,
    });
  },

  async submitTask(
    taskId: number,
    note: string
  ): Promise<ApiSuccessResponse<Omit<TaskDetailsResponse, "updates" | "attachments">>> {
    const response = await apiClient.post<
      ApiSuccessResponse<Omit<TaskDetailsResponse, "updates" | "attachments">>
    >(`/tasks/${taskId}/submit`, { note: note.trim() });
    return response.data;
  },
};
