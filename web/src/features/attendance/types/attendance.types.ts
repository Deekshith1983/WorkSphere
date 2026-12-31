import type { PaginationMeta } from "../../../types/api";

export type AttendanceStatusLabel =
  | "Present"
  | "Incomplete"
  | "Absent"
  | "Upcoming";

export interface AttendanceRecord {
  id: number;
  user_id: number;
  employee_name?: string | null;
  employee_code?: string | null;
  date: string;
  check_in_time: string | null;
  check_out_time: string | null;
  check_in_latitude: number | null;
  check_in_longitude: number | null;
  check_out_latitude: number | null;
  check_out_longitude: number | null;
  is_late: boolean;
  working_hours?: number | null;
  status: AttendanceStatusLabel;
}

export interface AttendanceListParams {
  user_id?: number;
  date?: string;
  from_date?: string;
  to_date?: string;
  status?: AttendanceStatusLabel;
  is_late?: "true" | "false";
  page?: number;
  limit?: number;
}

export interface AttendanceListResponse {
  items: AttendanceRecord[];
  pagination: PaginationMeta;
}

export interface TodayAttendanceSummary {
  timezone: string;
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

export interface AttendanceDailyPoint {
  date: string;
  present: number;
  incomplete: number;
  late: number;
  total_working_hours: number;
}

export interface AttendanceReportResponse {
  range: {
    period: string;
    from_date: string;
    to_date: string;
    timezone: string;
  };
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
  daily: AttendanceDailyPoint[];
}
