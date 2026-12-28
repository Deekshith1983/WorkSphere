import { env } from "../config/env";
import { reportRepository } from "../repositories/report.repository";
import { userRepository } from "../repositories";
import { AppError } from "../utils/appError";
import { getLocalDateAndTime } from "../utils/geo";
import type {
  AttendanceReportQuery,
  BaseReportQuery,
  IssueReportQuery,
  TaskReportQuery,
} from "../validators/report.validator";

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/**
 * Resolves a consistent YYYY-MM-DD date range in OFFICE_TIMEZONE.
 */
export function resolveDateRange(query: BaseReportQuery): {
  period: string;
  from_date: string;
  to_date: string;
  timezone: string;
} {
  const todayStr = getLocalDateAndTime(new Date(), env.OFFICE_TIMEZONE).dateStr;

  if (query.from_date || query.to_date || query.period === "custom") {
    const from = query.from_date ?? todayStr;
    const to = query.to_date ?? todayStr;
    if (from > to) {
      throw AppError.badRequest(
        "from_date cannot be later than to_date.",
        "INVALID_DATE_RANGE"
      );
    }
    return {
      period: "custom",
      from_date: from,
      to_date: to,
      timezone: env.OFFICE_TIMEZONE,
    };
  }

  const period = query.period ?? "month";
  if (period === "today") {
    return {
      period,
      from_date: todayStr,
      to_date: todayStr,
      timezone: env.OFFICE_TIMEZONE,
    };
  }

  if (period === "week") {
    return {
      period,
      from_date: addDays(todayStr, -6),
      to_date: todayStr,
      timezone: env.OFFICE_TIMEZONE,
    };
  }

  // Current calendar month in OFFICE_TIMEZONE
  const [y, m] = todayStr.split("-");
  return {
    period: "month",
    from_date: `${y}-${m}-01`,
    to_date: todayStr,
    timezone: env.OFFICE_TIMEZONE,
  };
}

export const reportService = {
  getDashboardOverview() {
    const todayStr = getLocalDateAndTime(new Date(), env.OFFICE_TIMEZONE).dateStr;
    const employees = reportRepository.getEmployeeCounts();
    const tasks = reportRepository.getTaskSummary();
    const issues = reportRepository.getIssueSummary();
    const attendanceToday = reportRepository.getTodayAttendanceSummary(todayStr);

    return {
      timezone: env.OFFICE_TIMEZONE,
      date: todayStr,
      employees,
      tasks,
      issues,
      attendance_today: attendanceToday,
    };
  },

  getTodayAttendanceSummary() {
    const todayStr = getLocalDateAndTime(new Date(), env.OFFICE_TIMEZONE).dateStr;
    return {
      timezone: env.OFFICE_TIMEZONE,
      ...reportRepository.getTodayAttendanceSummary(todayStr),
    };
  },

  getTaskSummary(query: BaseReportQuery) {
    const range = resolveDateRange(query);
    return {
      range,
      ...reportRepository.getTaskSummary({
        fromDate: query.period || query.from_date || query.to_date ? range.from_date : undefined,
        toDate: query.period || query.from_date || query.to_date ? range.to_date : undefined,
      }),
    };
  },

  getEmployeePerformanceList(query: BaseReportQuery) {
    const range = resolveDateRange(query);
    const items = reportRepository.getEmployeePerformance({
      fromDate: range.from_date,
      toDate: range.to_date,
    });
    return { range, items };
  },

  getEmployeePerformanceById(employeeId: number, query: BaseReportQuery) {
    const emp = userRepository.findById(employeeId);
    if (!emp || emp.role !== "employee") {
      throw AppError.notFound("Employee not found.", "EMPLOYEE_NOT_FOUND");
    }

    const range = resolveDateRange(query);
    const [summary] = reportRepository.getEmployeePerformance({
      fromDate: range.from_date,
      toDate: range.to_date,
      employeeId,
    });

    return { range, employee: summary };
  },

  getTaskReport(query: TaskReportQuery) {
    const range = resolveDateRange(query);
    const summary = reportRepository.getTaskSummary({
      fromDate: range.from_date,
      toDate: range.to_date,
      assignedTo: query.assigned_to,
      priority: query.priority,
      status: query.status,
    });

    const approvalRate =
      summary.total > 0
        ? Math.round((summary.approved / summary.total) * 10000) / 100
        : 0;
    const submittedOrApprovedRate =
      summary.total > 0
        ? Math.round(((summary.submitted + summary.approved) / summary.total) * 10000) / 100
        : 0;

    const byEmployee = reportRepository.getEmployeePerformance({
      fromDate: range.from_date,
      toDate: range.to_date,
      employeeId: query.assigned_to,
    }).map((e) => ({
      id: e.id,
      name: e.name,
      employee_code: e.employee_code,
      total_tasks: e.total_tasks,
      submitted_tasks: e.submitted_tasks,
      approved_tasks: e.approved_tasks,
      overdue_tasks: e.overdue_tasks,
    }));

    return {
      range,
      summary: {
        ...summary,
        approval_rate_percent: approvalRate,
        submission_rate_percent: submittedOrApprovedRate,
      },
      by_employee: byEmployee,
    };
  },

  getAttendanceReport(query: AttendanceReportQuery) {
    const range = resolveDateRange(query);
    const todayStr = getLocalDateAndTime(new Date(), env.OFFICE_TIMEZONE).dateStr;
    const report = reportRepository.getAttendanceReport({
      fromDate: range.from_date,
      toDate: range.to_date,
      todayStr,
      userId: query.user_id,
    });
    const todaySummary = reportRepository.getTodayAttendanceSummary(todayStr);

    return {
      range,
      today_status_breakdown: {
        present: todaySummary.present,
        incomplete: todaySummary.incomplete,
        absent: todaySummary.absent,
        upcoming: todaySummary.upcoming,
      },
      ...report,
    };
  },

  getIssueReport(query: IssueReportQuery) {
    const range = resolveDateRange(query);
    const summary = reportRepository.getIssueSummary({
      fromDate: range.from_date,
      toDate: range.to_date,
      assignedTo: query.assigned_to,
      status: query.status,
    });

    const completedTotal = summary.completed + summary.resolved + summary.closed;
    const completionRate =
      summary.total > 0
        ? Math.round((completedTotal / summary.total) * 10000) / 100
        : 0;

    return {
      range,
      summary: {
        ...summary,
        completion_rate_percent: completionRate,
      },
    };
  },
};
