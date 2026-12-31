import { useQuery } from "@tanstack/react-query";

import { reportsService } from "../services/reportsService";
import type {
  AttendanceReportParams,
  BaseReportParams,
  IssueReportParams,
  TaskReportParams,
} from "../types/report.types";

export const reportKeys = {
  employees: (params: BaseReportParams) =>
    ["reports", "employees", params] as const,
  tasks: (params: TaskReportParams) => ["reports", "tasks", params] as const,
  attendance: (params: AttendanceReportParams) =>
    ["reports", "attendance", params] as const,
  issues: (params: IssueReportParams) => ["reports", "issues", params] as const,
};

export function useEmployeesReport(params: BaseReportParams, enabled = true) {
  return useQuery({
    queryKey: reportKeys.employees(params),
    queryFn: () => reportsService.getEmployeesReport(params),
    enabled,
    staleTime: 30_000,
  });
}

export function useTasksReport(params: TaskReportParams, enabled = true) {
  return useQuery({
    queryKey: reportKeys.tasks(params),
    queryFn: () => reportsService.getTasksReport(params),
    enabled,
    staleTime: 30_000,
  });
}

export function useAttendanceReport(
  params: AttendanceReportParams,
  enabled = true
) {
  return useQuery({
    queryKey: reportKeys.attendance(params),
    queryFn: () => reportsService.getAttendanceReport(params),
    enabled,
    staleTime: 30_000,
  });
}

export function useIssuesReport(params: IssueReportParams, enabled = true) {
  return useQuery({
    queryKey: reportKeys.issues(params),
    queryFn: () => reportsService.getIssuesReport(params),
    enabled,
    staleTime: 30_000,
  });
}
