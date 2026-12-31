import { apiClient } from "../../../services/apiClient";
import type { ApiSuccessResponse } from "../../../types/api";
import type {
  AttendanceListParams,
  AttendanceListResponse,
  AttendanceRecord,
  AttendanceReportResponse,
  TodayAttendanceSummary,
} from "../types/attendance.types";

export const attendanceService = {
  async getTodaySummary(): Promise<
    ApiSuccessResponse<TodayAttendanceSummary>
  > {
    const response = await apiClient.get<
      ApiSuccessResponse<TodayAttendanceSummary>
    >("/dashboard/attendance-summary");
    return response.data;
  },

  async list(
    params: AttendanceListParams
  ): Promise<ApiSuccessResponse<AttendanceListResponse>> {
    const clean: Record<string, string | number> = {};
    if (params.user_id) clean.user_id = params.user_id;
    if (params.date) clean.date = params.date;
    if (params.from_date) clean.from_date = params.from_date;
    if (params.to_date) clean.to_date = params.to_date;
    if (params.status) clean.status = params.status;
    if (params.is_late) clean.is_late = params.is_late;
    if (params.page) clean.page = params.page;
    if (params.limit) clean.limit = params.limit;

    const response = await apiClient.get<
      ApiSuccessResponse<AttendanceListResponse>
    >("/attendance", { params: clean });
    return response.data;
  },

  async getById(id: number): Promise<ApiSuccessResponse<AttendanceRecord>> {
    const response = await apiClient.get<ApiSuccessResponse<AttendanceRecord>>(
      `/attendance/${id}`
    );
    return response.data;
  },

  async getReport(params: {
    period: "week" | "month" | "custom";
    from_date?: string;
    to_date?: string;
    user_id?: number;
  }): Promise<ApiSuccessResponse<AttendanceReportResponse>> {
    const clean: Record<string, string | number> = { period: params.period };
    if (params.from_date) clean.from_date = params.from_date;
    if (params.to_date) clean.to_date = params.to_date;
    if (params.user_id) clean.user_id = params.user_id;

    const response = await apiClient.get<
      ApiSuccessResponse<AttendanceReportResponse>
    >("/reports/attendance", { params: clean });
    return response.data;
  },
};
