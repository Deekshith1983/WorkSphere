export interface EmployeeCounts {
  total: number;
  active: number;
  inactive: number;
}

export interface TaskSummaryCounts {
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
}

export interface IssueSummaryCounts {
  total: number;
  reported: number;
  assigned: number;
  in_progress: number;
  completed: number;
  resolved: number;
  closed: number;
  pending: number;
  overdue: number;
}

export interface TodayAttendanceCounts {
  date: string;
  total_active_employees: number;
  present: number;
  incomplete: number;
  currently_working: number;
  not_checked_in: number;
  absent: number;
  upcoming: number;
  late: number;
  total_working_hours: number;
}

export interface DashboardOverviewResponse {
  timezone: string;
  date: string;
  employees: EmployeeCounts;
  tasks: TaskSummaryCounts;
  issues: IssueSummaryCounts;
  attendance_today: TodayAttendanceCounts;
}

export type DashboardPeriod = "all" | "today" | "week" | "month" | "custom";

export interface DashboardTaskSummaryResponse extends TaskSummaryCounts {
  range: {
    period: string;
    from_date: string;
    to_date: string;
    timezone: string;
  };
}

export interface RecentEmployeeItem {
  id: number;
  employee_code: string | null;
  name: string;
  designation: string | null;
  is_active: boolean;
}

export interface RecentTaskItem {
  id: number;
  title: string;
  priority: "High" | "Medium" | "Low";
  status: "assigned" | "accepted" | "in_progress" | "submitted" | "approved" | "rejected";
  due_at: string | null;
  issue_id?: number | null;
  is_overdue: boolean;
  assigned_to_name?: string | null;
}

export interface RecentIssueItem {
  id: number;
  title: string;
  status: "reported" | "assigned" | "in_progress" | "completed" | "resolved" | "closed";
  reported_by_name?: string | null;
  created_at: string;
}

export interface RecentListResponse<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}
