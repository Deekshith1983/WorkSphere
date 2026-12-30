import { apiClient } from "../../../services/apiClient";
import type { ApiSuccessResponse } from "../../../types/api";
import type {
  CreateTaskPayload,
  TaskDetailsResponse,
  TaskItem,
  TaskListParams,
  TaskListResponse,
  TaskUpdateItem,
  UpdateTaskPayload,
} from "../types/task.types";

export const taskService = {
  async list(
    params: TaskListParams
  ): Promise<ApiSuccessResponse<TaskListResponse>> {
    const clean: Record<string, string | number> = {};
    if (params.search?.trim()) clean.search = params.search.trim();
    if (params.status) clean.status = params.status;
    if (params.priority) clean.priority = params.priority;
    if (params.assigned_to) clean.assigned_to = params.assigned_to;
    if (params.due_after) clean.due_after = params.due_after;
    if (params.due_before) clean.due_before = params.due_before;
    if (params.overdue) clean.overdue = params.overdue;
    if (params.page) clean.page = params.page;
    if (params.limit) clean.limit = params.limit;

    const response = await apiClient.get<ApiSuccessResponse<TaskListResponse>>(
      "/tasks",
      { params: clean }
    );
    return response.data;
  },

  async getById(id: number): Promise<ApiSuccessResponse<TaskDetailsResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<TaskDetailsResponse>
    >(`/tasks/${id}`);
    return response.data;
  },

  async getUpdates(id: number): Promise<ApiSuccessResponse<TaskUpdateItem[]>> {
    const response = await apiClient.get<ApiSuccessResponse<TaskUpdateItem[]>>(
      `/tasks/${id}/updates`
    );
    return response.data;
  },

  async create(
    payload: CreateTaskPayload
  ): Promise<ApiSuccessResponse<TaskItem>> {
    const response = await apiClient.post<ApiSuccessResponse<TaskItem>>(
      "/tasks",
      payload
    );
    return response.data;
  },

  async update(
    id: number,
    payload: UpdateTaskPayload
  ): Promise<ApiSuccessResponse<TaskItem>> {
    const response = await apiClient.put<ApiSuccessResponse<TaskItem>>(
      `/tasks/${id}`,
      payload
    );
    return response.data;
  },

  async assign(
    id: number,
    assignedTo: number,
    note?: string
  ): Promise<ApiSuccessResponse<TaskItem>> {
    const response = await apiClient.patch<ApiSuccessResponse<TaskItem>>(
      `/tasks/${id}/assign`,
      { assigned_to: assignedTo, ...(note ? { note } : {}) }
    );
    return response.data;
  },

  async review(
    id: number,
    payload: {
      decision: "approve" | "request_changes";
      note?: string;
      due_at?: string;
    }
  ): Promise<ApiSuccessResponse<TaskItem>> {
    const response = await apiClient.patch<ApiSuccessResponse<TaskItem>>(
      `/tasks/${id}/review`,
      payload
    );
    return response.data;
  },

  async decideRejection(
    id: number,
    payload: {
      decision: "approve" | "deny";
      note?: string;
    }
  ): Promise<ApiSuccessResponse<TaskItem>> {
    const response = await apiClient.patch<ApiSuccessResponse<TaskItem>>(
      `/tasks/${id}/rejection-decision`,
      payload
    );
    return response.data;
  },
};
