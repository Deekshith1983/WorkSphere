export type ReportPeriod = "today" | "week" | "month" | "custom";
export type ReportTaskPriority = "High" | "Medium" | "Low";
export type ReportTaskStatus =
  | "assigned"
  | "accepted"
  | "rejected"
  | "in_progress"
  | "submitted"
  | "approved";
export type ReportIssueStatus =
  | "reported"
  | "assigned"
  | "in_progress"
  | "completed"
  | "resolved"
  | "closed";

export interface ReportDateRange {
  period: string;
  from_date: string;
  to_date: string;
  timezone: string;
}

export interface BaseReportParams {
  period?: ReportPeriod;
  from_date?: string;
  to_date?: string;
}

export interface TaskReportParams extends BaseReportParams {
  assigned_to?: number;
  priority?: ReportTaskPriority;
  status?: ReportTaskStatus;
}

export interface AttendanceReportParams extends BaseReportParams {
  user_id?: number;
}

export interface IssueReportParams extends BaseReportParams {
  assigned_to?: number;
  status?: ReportIssueStatus;
}

export interface EmployeePerformanceItem {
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
  rejection_requests: number;
  approved_rejections: number;
  attendance_days: number;
  present_days: number;
  incomplete_days: number;
  late_days: number;
  total_working_hours: number;
  assigned_issues: number;
  completed_issues: number;
}

export interface EmployeesReportResponse {
  range: ReportDateRange;
  items: EmployeePerformanceItem[];
}

export interface TaskReportSummary {
  total: number;
  assigned: number;
  accepted: number;
  rejected: number;
  in_progress: number;
  submitted: number;
  approved: number;
  pending: number;
  overdue: number;
  awaiting_review: number;
  by_priority: {
    High: number;
    Medium: number;
    Low: number;
  };
  approval_rate_percent: number;
  submission_rate_percent: number;
}

export interface TaskReportEmployeeRow {
  id: number;
  name: string;
  employee_code: string | null;
  total_tasks: number;
  submitted_tasks: number;
  approved_tasks: number;
  overdue_tasks: number;
}

export interface TaskReportResponse {
  range: ReportDateRange;
  summary: TaskReportSummary;
  by_employee: TaskReportEmployeeRow[];
}

export interface AttendanceDailyRow {
  date: string;
  present: number;
  incomplete: number;
  late: number;
  total_working_hours: number;
}

export interface AttendanceEmployeeRow {
  user_id: number;
  name: string;
  employee_code: string | null;
  recorded_days: number;
  present_days: number;
  incomplete_days: number;
  late_days: number;
  total_working_hours: number;
}

export interface AttendanceReportResponse {
  range: ReportDateRange;
  today_status_breakdown: {
    present: number;
    incomplete: number;
    absent: number;
    upcoming: number;
  };
  summary: {
    recorded_days: number;
    present_days: number;
    incomplete_days: number;
    late_days: number;
    total_working_hours: number;
  };
  daily: AttendanceDailyRow[];
  by_employee: AttendanceEmployeeRow[];
}

export interface IssueReportSummary {
  total: number;
  reported: number;
  assigned: number;
  in_progress: number;
  completed: number;
  resolved: number;
  closed: number;
  pending: number;
  overdue: number;
  completion_rate_percent: number;
}

export interface IssueReportResponse {
  range: ReportDateRange;
  summary: IssueReportSummary;
}
