import { useQuery } from "@tanstack/react-query";

import { attendanceService } from "../services/attendanceService";
import type { AttendanceListParams } from "../types/attendance.types";

export const attendanceKeys = {
  today: ["attendance", "today-summary"] as const,
  list: (params: AttendanceListParams) => ["attendance", "list", params] as const,
  report: (period: "week" | "month" | "custom", from?: string, to?: string, userId?: number) =>
    ["attendance", "report", period, from ?? "", to ?? "", userId ?? 0] as const,
};

export function useTodayAttendanceSummary() {
  return useQuery({
    queryKey: attendanceKeys.today,
    queryFn: () => attendanceService.getTodaySummary(),
    staleTime: 20_000,
  });
}

export function useAttendanceList(
  params: AttendanceListParams,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: attendanceKeys.list(params),
    queryFn: () => attendanceService.list(params),
    enabled: options?.enabled ?? true,
    staleTime: 20_000,
  });
}

export function useAttendanceReport(params: {
  period: "week" | "month" | "custom";
  from_date?: string;
  to_date?: string;
  user_id?: number;
}) {
  return useQuery({
    queryKey: attendanceKeys.report(
      params.period,
      params.from_date,
      params.to_date,
      params.user_id
    ),
    queryFn: () => attendanceService.getReport(params),
    staleTime: 30_000,
  });
}
