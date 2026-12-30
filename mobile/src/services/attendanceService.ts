import type { ApiSuccessResponse, PaginationMeta } from "../types";
import { apiClient } from "./apiClient";

export type DailyAttendanceStatus = "Present" | "Incomplete" | "Absent";

export interface AllowedSite {
  source: "task" | "office";
  task_id: number | null;
  label: string;
  latitude: number;
  longitude: number;
  radius_m: number;
}

export interface AttendanceRecord {
  id: number;
  user_id: number;
  date: string;
  is_late: boolean;
  punctuality: "late" | "in_time" | null;
  status: DailyAttendanceStatus;
  check_in_time: string | null;
  check_in_latitude: number | null;
  check_in_longitude: number | null;
  check_out_time: string | null;
  check_out_latitude: number | null;
  check_out_longitude: number | null;
  working_hours: number | null;
}

export interface AttendanceActionResponse extends AttendanceRecord {
  matched_site: AllowedSite;
  distance_m: number;
}

export interface TodayAttendanceResponse {
  date: string;
  attendance_required: boolean;
  status: DailyAttendanceStatus;
  record: AttendanceRecord | null;
  allowed_sites: AllowedSite[];
}

export interface AttendanceActionPayload {
  location_enabled: boolean;
  latitude: number;
  longitude: number;
  device_id: string;
}

export interface MyAttendanceParams {
  from_date?: string;
  to_date?: string;
  page?: number;
  limit?: number;
}

export interface MyAttendanceResponse {
  items: AttendanceRecord[];
  pagination: PaginationMeta;
}

export const attendanceService = {
  async getToday(): Promise<ApiSuccessResponse<TodayAttendanceResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<TodayAttendanceResponse>
    >("/attendance/today");
    return response.data;
  },

  async checkIn(
    payload: AttendanceActionPayload
  ): Promise<ApiSuccessResponse<AttendanceActionResponse>> {
    const response = await apiClient.post<
      ApiSuccessResponse<AttendanceActionResponse>
    >("/attendance/check-in", payload);
    return response.data;
  },

  async checkOut(
    payload: AttendanceActionPayload
  ): Promise<ApiSuccessResponse<AttendanceActionResponse>> {
    const response = await apiClient.post<
      ApiSuccessResponse<AttendanceActionResponse>
    >("/attendance/check-out", payload);
    return response.data;
  },

  async getMyAttendance(
    params: MyAttendanceParams = { page: 1, limit: 30 }
  ): Promise<ApiSuccessResponse<MyAttendanceResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<MyAttendanceResponse>
    >("/attendance/my-attendance", { params });
    return response.data;
  },
};
