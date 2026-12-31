import { apiClient } from "../../../services/apiClient";
import type { ApiSuccessResponse } from "../../../types/api";
import type {
  AttendanceReportParams,
  AttendanceReportResponse,
  BaseReportParams,
  EmployeesReportResponse,
  IssueReportParams,
  IssueReportResponse,
  TaskReportParams,
  TaskReportResponse,
} from "../types/report.types";

function cleanQuery(params: Record<string, string | number | undefined>) {
  const result: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") {
      result[k] = v;
    }
  }
  return result;
}

export const reportsService = {
  async getEmployeesReport(
    params: BaseReportParams = {}
  ): Promise<ApiSuccessResponse<EmployeesReportResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<EmployeesReportResponse>
    >("/reports/employees", {
      params: cleanQuery({
        period: params.period,
        from_date: params.from_date,
        to_date: params.to_date,
      }),
    });
    return response.data;
  },

  async getTasksReport(
    params: TaskReportParams = {}
  ): Promise<ApiSuccessResponse<TaskReportResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<TaskReportResponse>
    >("/reports/tasks", {
      params: cleanQuery({
        period: params.period,
        from_date: params.from_date,
        to_date: params.to_date,
        assigned_to: params.assigned_to,
        priority: params.priority,
        status: params.status,
      }),
    });
    return response.data;
  },

  async getAttendanceReport(
    params: AttendanceReportParams = {}
  ): Promise<ApiSuccessResponse<AttendanceReportResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<AttendanceReportResponse>
    >("/reports/attendance", {
      params: cleanQuery({
        period: params.period,
        from_date: params.from_date,
        to_date: params.to_date,
        user_id: params.user_id,
      }),
    });
    return response.data;
  },

  async getIssuesReport(
    params: IssueReportParams = {}
  ): Promise<ApiSuccessResponse<IssueReportResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<IssueReportResponse>
    >("/reports/issues", {
      params: cleanQuery({
        period: params.period,
        from_date: params.from_date,
        to_date: params.to_date,
        assigned_to: params.assigned_to,
        status: params.status,
      }),
    });
    return response.data;
  },
};
