import type { PaginationMeta } from "../../../types/api";

export type IssueLifecycleStatus =
  | "reported"
  | "assigned"
  | "in_progress"
  | "completed"
  | "resolved"
  | "closed";

export interface IssueAttachment {
  id: number;
  issue_id: number;
  file_path: string;
  url: string;
  uploaded_at: string;
}

export interface IssueItem {
  id: number;
  title: string;
  description: string | null;
  reported_by: number;
  reported_by_name?: string | null;
  reported_by_code?: string | null;
  assigned_to: number | null;
  assigned_to_name?: string | null;
  assigned_to_code?: string | null;
  latitude: number | null;
  longitude: number | null;
  status: IssueLifecycleStatus;
  due_at: string | null;
  linked_task_id: number | null;
  created_at: string;
}

export interface IssueDetailsResponse extends IssueItem {
  attachments: IssueAttachment[];
}

export interface IssueListParams {
  search?: string;
  status?: IssueLifecycleStatus;
  assigned_to?: number;
  reported_by?: number;
  from_date?: string;
  to_date?: string;
  page?: number;
  limit?: number;
}

export interface IssueListResponse {
  items: IssueItem[];
  pagination: PaginationMeta;
}

export interface AssignIssuePayload {
  assigned_to: number;
  due_at?: string | null;
}

export interface ConvertIssueToTaskPayload {
  title?: string;
  description?: string | null;
  assigned_to: number;
  priority: "High" | "Medium" | "Low";
  start_date: string;
  due_at: string;
  latitude?: number | null;
  longitude?: number | null;
  radius_m?: number | null;
}
