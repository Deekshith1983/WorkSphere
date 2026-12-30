import { apiClient } from "../../../services/apiClient";
import type { ApiSuccessResponse } from "../../../types/api";
import type {
  DashboardOverviewResponse,
  DashboardPeriod,
  DashboardTaskSummaryResponse,
  RecentEmployeeItem,
  RecentIssueItem,
  RecentListResponse,
  RecentTaskItem,
} from "../types/dashboard.types";

export const dashboardService = {
  async getOverview(): Promise<ApiSuccessResponse<DashboardOverviewResponse>> {
    const response = await apiClient.get<
      ApiSuccessResponse<DashboardOverviewResponse>
    >("/dashboard/overview");
    return response.data;
  },

  async getTaskSummary(params: {
    period: DashboardPeriod;
    fromDate?: string;
    toDate?: string;
  }): Promise<ApiSuccessResponse<DashboardTaskSummaryResponse>> {
    const query: Record<string, string> = {};
    if (params.period === "custom" && params.fromDate && params.toDate) {
      query.period = "custom";
      query.from_date = params.fromDate;
      query.to_date = params.toDate;
    } else if (
      params.period === "today" ||
      params.period === "week" ||
      params.period === "month"
    ) {
      query.period = params.period;
    }

    const response = await apiClient.get<
      ApiSuccessResponse<DashboardTaskSummaryResponse>
    >("/dashboard/task-summary", { params: query });
    return response.data;
  },

  async getRecentEmployees(): Promise<
    ApiSuccessResponse<RecentListResponse<RecentEmployeeItem>>
  > {
    const response = await apiClient.get<
      ApiSuccessResponse<RecentListResponse<RecentEmployeeItem>>
    >("/employees", {
      params: { page: 1, limit: 5, sort_by: "id", sort_order: "desc" },
    });
    return response.data;
  },

  async getRecentTasks(): Promise<
    ApiSuccessResponse<RecentListResponse<RecentTaskItem>>
  > {
    const response = await apiClient.get<
      ApiSuccessResponse<RecentListResponse<RecentTaskItem>>
    >("/tasks", {
      params: { page: 1, limit: 5 },
    });
    return response.data;
  },

  async getRecentIssues(): Promise<
    ApiSuccessResponse<RecentListResponse<RecentIssueItem>>
  > {
    const response = await apiClient.get<
      ApiSuccessResponse<RecentListResponse<RecentIssueItem>>
    >("/issues", {
      params: { page: 1, limit: 5 },
    });
    return response.data;
  },
};
