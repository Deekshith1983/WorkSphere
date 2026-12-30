import type { PaginationMeta } from "../../../types/api";

export interface Employee {
  id: number;
  employee_code: string | null;
  name: string;
  initials: string;
  email: string;
  phone: string | null;
  role: "employee" | "admin";
  designation: string | null;
  is_active: boolean;
  has_device_registered: boolean;
  profile_photo_url: string | null;
  must_change_password: boolean;
}

export interface CreateEmployeePayload {
  employee_code: string;
  name: string;
  email: string;
  phone?: string | null;
  designation?: string | null;
  password?: string;
}

export interface CreateEmployeeResponse {
  employee: Employee;
  temporary_password: string;
  temporary_password_expires_at: string;
  credentials_email_sent: boolean;
  password_change_notice: string;
}

export interface UpdateEmployeePayload {
  employee_code?: string;
  name?: string;
  email?: string;
  phone?: string | null;
  designation?: string | null;
}

export interface EmployeeListParams {
  search?: string;
  designation?: string;
  is_active?: "true" | "false";
  sort_by?: "id" | "name" | "employee_code" | "email" | "designation" | "is_active";
  sort_order?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export interface EmployeeListResponse {
  items: Employee[];
  pagination: PaginationMeta;
}

export interface EmployeePerformanceSummary {
  id: number;
  name: string;
  employee_code: string | null;
  designation: string | null;
  is_active: number;
  total_tasks: number;
  pending_tasks: number;
  in_progress_tasks: number;
  submitted_tasks: number;
  approved_tasks: number;
  overdue_tasks: number;
  attendance_days: number;
  present_days: number;
  incomplete_days: number;
  assigned_issues: number;
  completed_issues: number;
}

export interface EmployeePerformanceResponse {
  range: {
    period: string;
    from_date: string;
    to_date: string;
    timezone: string;
  };
  employee: EmployeePerformanceSummary;
}
