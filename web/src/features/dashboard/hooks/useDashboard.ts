import { useQuery } from "@tanstack/react-query";

import { dashboardService } from "../services/dashboardService";
import type { DashboardPeriod } from "../types/dashboard.types";

export const dashboardKeys = {
  overview: ["dashboard", "overview"] as const,
  taskSummary: (period: DashboardPeriod, fromDate?: string, toDate?: string) =>
    ["dashboard", "task-summary", period, fromDate ?? "", toDate ?? ""] as const,
  recentEmployees: ["dashboard", "recent-employees"] as const,
  recentTasks: ["dashboard", "recent-tasks"] as const,
  recentIssues: ["dashboard", "recent-issues"] as const,
};

export function useDashboardOverview() {
  return useQuery({
    queryKey: dashboardKeys.overview,
    queryFn: () => dashboardService.getOverview(),
    staleTime: 30_000,
  });
}

export function useDashboardTaskSummary(
  period: DashboardPeriod,
  fromDate?: string,
  toDate?: string
) {
  const ready =
    period !== "custom" || (Boolean(fromDate) && Boolean(toDate));

  return useQuery({
    queryKey: dashboardKeys.taskSummary(period, fromDate, toDate),
    queryFn: () =>
      dashboardService.getTaskSummary({ period, fromDate, toDate }),
    enabled: ready,
    staleTime: 30_000,
  });
}

export function useRecentEmployees() {
  return useQuery({
    queryKey: dashboardKeys.recentEmployees,
    queryFn: () => dashboardService.getRecentEmployees(),
    staleTime: 60_000,
  });
}

export function useRecentTasks() {
  return useQuery({
    queryKey: dashboardKeys.recentTasks,
    queryFn: () => dashboardService.getRecentTasks(),
    staleTime: 30_000,
  });
}

export function useRecentIssues() {
  return useQuery({
    queryKey: dashboardKeys.recentIssues,
    queryFn: () => dashboardService.getRecentIssues(),
    staleTime: 30_000,
  });
}
