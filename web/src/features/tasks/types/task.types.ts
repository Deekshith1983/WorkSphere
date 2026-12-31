import type { PaginationMeta } from "../../../types/api";

export type TaskPriority = "High" | "Medium" | "Low";
export type TaskLifecycleStatus =
  | "assigned"
  | "accepted"
  | "in_progress"
  | "submitted"
  | "approved"
  | "rejected";
export type RejectionStatus = "none" | "pending" | "approved" | "denied";

export interface TaskAttachment {
  id: number;
  task_id: number;
  file_path: string;
  url: string;
  uploaded_at: string;
}

export interface TaskUpdateItem {
  id: number;
  task_id: number;
  user_id: number;
  user_name?: string;
  user_role?: "admin" | "employee";
  status?: string;
  update_type?: string;
  note: string;
  created_at: string;
}

export interface TaskOriginalIssue {
  id: number;
  title: string;
  description: string | null;
  status: string;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
}

export interface TaskItem {
  id: number;
  title: string;
  description: string | null;
  assigned_to: number;
  assigned_to_name?: string | null;
  assigned_to_code?: string | null;
  created_by: number;
  priority: TaskPriority;
  start_date: string;
  due_at: string;
  status: TaskLifecycleStatus;
  latitude: number | null;
  longitude: number | null;
  radius_m: number | null;
  issue_id: number | null;
  is_overdue: boolean;
  rejection_status: RejectionStatus;
  created_at?: string;
}

export interface TaskDetailsResponse extends TaskItem {
  attachments: TaskAttachment[];
  updates: TaskUpdateItem[];
  origin?: "regular" | "issue";
  original_issue?: TaskOriginalIssue | null;
  submission_summary?: string | null;
}

export interface CreateTaskPayload {
  title: string;
  description?: string | null;
  assigned_to: number;
  priority: TaskPriority;
  start_date: string;
  due_at: string;
  latitude: number;
  longitude: number;
  radius_m: number;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string | null;
  priority?: TaskPriority;
  start_date?: string;
  due_at?: string;
  latitude?: number;
  longitude?: number;
  radius_m?: number;
}

export interface TaskListParams {
  search?: string;
  status?: TaskLifecycleStatus;
  priority?: TaskPriority;
  assigned_to?: number;
  due_after?: string;
  due_before?: string;
  overdue?: "true" | "false";
  page?: number;
  limit?: number;
}

export interface TaskListResponse {
  items: TaskItem[];
  pagination: PaginationMeta;
}
