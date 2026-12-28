import { mapSqliteError } from "../db/errors";
import { getStatement } from "../db/statements";
import type { TaskPriority, TaskStatus, IssueStatus } from "../db/types";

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
  by_priority: { High: number; Medium: number; Low: number };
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

export interface EmployeePerformanceRow {
  id: number;
  name: string;
  employee_code: string | null;
  designation: string | null;
  is_active: number;
  total_tasks: number;
  pending_tasks: number;
  in_progress_tasks: number;
  submitted_tasks: number;
  approved_tasks: number;
  overdue_tasks: number;
  rejection_requests: number;
  approved_rejections: number;
  attendance_days: number;
  present_days: number;
  incomplete_days: number;
  late_days: number;
  total_working_hours: number;
  assigned_issues: number;
  completed_issues: number;
}

export const reportRepository = {
  getEmployeeCounts(): EmployeeCounts {
    try {
      const row = getStatement(
        `SELECT
           COUNT(*) AS total,
           COALESCE(SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END), 0) AS active,
           COALESCE(SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END), 0) AS inactive
         FROM users
         WHERE role = 'employee'`
      ).get() as EmployeeCounts;
      return row;
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  getTaskSummary(filters: {
    fromDate?: string;
    toDate?: string;
    assignedTo?: number;
    priority?: TaskPriority;
    status?: TaskStatus;
  } = {}): TaskSummaryCounts {
    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (filters.fromDate) {
      conditions.push("date(start_date) >= date(?)");
      params.push(filters.fromDate);
    }
    if (filters.toDate) {
      conditions.push("date(start_date) <= date(?)");
      params.push(filters.toDate);
    }
    if (typeof filters.assignedTo === "number") {
      conditions.push("assigned_to = ?");
      params.push(filters.assignedTo);
    }
    if (filters.priority) {
      conditions.push("priority = ?");
      params.push(filters.priority);
    }
    if (filters.status) {
      conditions.push("status = ?");
      params.push(filters.status);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    try {
      const row = getStatement(
        `SELECT
           COUNT(*) AS total,
           COALESCE(SUM(CASE WHEN status = 'assigned' THEN 1 ELSE 0 END), 0) AS assigned,
           COALESCE(SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END), 0) AS accepted,
           COALESCE(SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END), 0) AS rejected,
           COALESCE(SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END), 0) AS in_progress,
           COALESCE(SUM(CASE WHEN status = 'submitted' THEN 1 ELSE 0 END), 0) AS submitted,
           COALESCE(SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END), 0) AS approved,
           COALESCE(SUM(CASE WHEN status IN ('assigned', 'accepted') THEN 1 ELSE 0 END), 0) AS pending,
           COALESCE(SUM(CASE WHEN status NOT IN ('submitted', 'approved') AND datetime(due_at) < datetime('now') THEN 1 ELSE 0 END), 0) AS overdue,
           COALESCE(SUM(CASE WHEN status = 'submitted' THEN 1 ELSE 0 END), 0) AS awaiting_review,
           COALESCE(SUM(CASE WHEN priority = 'High' THEN 1 ELSE 0 END), 0) AS priority_high,
           COALESCE(SUM(CASE WHEN priority = 'Medium' THEN 1 ELSE 0 END), 0) AS priority_medium,
           COALESCE(SUM(CASE WHEN priority = 'Low' THEN 1 ELSE 0 END), 0) AS priority_low
         FROM tasks
         ${whereSql}`
      ).get(...params) as {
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
        priority_high: number;
        priority_medium: number;
        priority_low: number;
      };

      return {
        total: row.total,
        assigned: row.assigned,
        accepted: row.accepted,
        rejected: row.rejected,
        in_progress: row.in_progress,
        submitted: row.submitted,
        approved: row.approved,
        pending: row.pending,
        overdue: row.overdue,
        awaiting_review: row.awaiting_review,
        by_priority: {
          High: row.priority_high,
          Medium: row.priority_medium,
          Low: row.priority_low,
        },
      };
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  getIssueSummary(filters: {
    fromDate?: string;
    toDate?: string;
    assignedTo?: number;
    status?: IssueStatus;
  } = {}): IssueSummaryCounts {
    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (filters.fromDate) {
      conditions.push("date(created_at) >= date(?)");
      params.push(filters.fromDate);
    }
    if (filters.toDate) {
      conditions.push("date(created_at) <= date(?)");
      params.push(filters.toDate);
    }
    if (typeof filters.assignedTo === "number") {
      conditions.push("assigned_to = ?");
      params.push(filters.assignedTo);
    }
    if (filters.status) {
      conditions.push("status = ?");
      params.push(filters.status);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    try {
      return getStatement(
        `SELECT
           COUNT(*) AS total,
           COALESCE(SUM(CASE WHEN status = 'reported' THEN 1 ELSE 0 END), 0) AS reported,
           COALESCE(SUM(CASE WHEN status = 'assigned' THEN 1 ELSE 0 END), 0) AS assigned,
           COALESCE(SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END), 0) AS in_progress,
           COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) AS completed,
           COALESCE(SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END), 0) AS resolved,
           COALESCE(SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END), 0) AS closed,
           COALESCE(SUM(CASE WHEN status IN ('reported', 'assigned') THEN 1 ELSE 0 END), 0) AS pending,
           COALESCE(SUM(CASE WHEN status NOT IN ('completed', 'resolved', 'closed') AND due_at IS NOT NULL AND datetime(due_at) < datetime('now') THEN 1 ELSE 0 END), 0) AS overdue
         FROM issues
         ${whereSql}`
      ).get(...params) as IssueSummaryCounts;
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  getTodayAttendanceSummary(dateStr: string): TodayAttendanceCounts {
    try {
      const empCounts = getStatement(
        `SELECT COUNT(*) AS total FROM users WHERE role = 'employee' AND is_active = 1`
      ).get() as { total: number };

      const attRow = getStatement(
        `SELECT
           COALESCE(SUM(CASE WHEN a.check_in_time IS NOT NULL AND a.check_out_time IS NOT NULL THEN 1 ELSE 0 END), 0) AS present,
           COALESCE(SUM(CASE WHEN a.check_in_time IS NOT NULL AND a.check_out_time IS NULL THEN 1 ELSE 0 END), 0) AS incomplete,
           COALESCE(SUM(CASE WHEN a.is_late = 1 THEN 1 ELSE 0 END), 0) AS late,
           ROUND(COALESCE(SUM(
             CASE
               WHEN a.check_in_time IS NOT NULL AND a.check_out_time IS NOT NULL
                 THEN (julianday(a.check_out_time) - julianday(a.check_in_time)) * 24.0
               ELSE 0
             END
           ), 0), 2) AS total_working_hours
         FROM attendance a
         JOIN users u ON u.id = a.user_id AND u.role = 'employee' AND u.is_active = 1
         WHERE a.date = ?`
      ).get(dateStr) as {
        present: number;
        incomplete: number;
        late: number;
        total_working_hours: number;
      };

      const absentRow = getStatement(
        `SELECT COUNT(*) AS absent
         FROM users u
         WHERE u.role = 'employee'
           AND u.is_active = 1
           AND NOT EXISTS (
             SELECT 1 FROM attendance a
             WHERE a.user_id = u.id AND a.date = ? AND a.check_in_time IS NOT NULL
           )
           AND EXISTS (
             SELECT 1 FROM tasks t
             WHERE t.assigned_to = u.id
               AND t.status IN ('assigned', 'accepted', 'in_progress')
               AND date(t.start_date) <= date(?)
           )`
      ).get(dateStr, dateStr) as { absent: number };

      const checkedIn = attRow.present + attRow.incomplete;
      const notCheckedIn = Math.max(0, empCounts.total - checkedIn);
      const upcoming = Math.max(0, notCheckedIn - absentRow.absent);

      return {
        date: dateStr,
        total_active_employees: empCounts.total,
        present: attRow.present,
        incomplete: attRow.incomplete,
        currently_working: attRow.incomplete,
        not_checked_in: notCheckedIn,
        absent: absentRow.absent,
        upcoming,
        late: attRow.late,
        total_working_hours: attRow.total_working_hours,
      };
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  getAttendanceReport(filters: {
    fromDate: string;
    toDate: string;
    todayStr: string;
    userId?: number;
  }) {
    const conditions = ["date >= ?", "date <= ?"];
    const params: Array<string | number> = [filters.fromDate, filters.toDate];
    if (typeof filters.userId === "number") {
      conditions.push("user_id = ?");
      params.push(filters.userId);
    }
    const whereSql = `WHERE ${conditions.join(" AND ")}`;

    try {
      const summary = getStatement(
        `SELECT
           COUNT(*) AS recorded_days,
           COALESCE(SUM(CASE WHEN check_in_time IS NOT NULL AND check_out_time IS NOT NULL THEN 1 ELSE 0 END), 0) AS present_days,
           COALESCE(SUM(CASE WHEN check_in_time IS NOT NULL AND check_out_time IS NULL THEN 1 ELSE 0 END), 0) AS incomplete_days,
           COALESCE(SUM(CASE WHEN is_late = 1 THEN 1 ELSE 0 END), 0) AS late_days,
           ROUND(COALESCE(SUM(
             CASE
               WHEN check_in_time IS NOT NULL AND check_out_time IS NOT NULL
                 THEN (julianday(check_out_time) - julianday(check_in_time)) * 24.0
               ELSE 0
             END
           ), 0), 2) AS total_working_hours
         FROM attendance
         ${whereSql}`
      ).get(...params) as {
        recorded_days: number;
        present_days: number;
        incomplete_days: number;
        late_days: number;
        total_working_hours: number;
      };

      const daily = getStatement(
        `SELECT
           date,
           COALESCE(SUM(CASE WHEN check_in_time IS NOT NULL AND check_out_time IS NOT NULL THEN 1 ELSE 0 END), 0) AS present,
           COALESCE(SUM(CASE WHEN check_in_time IS NOT NULL AND check_out_time IS NULL THEN 1 ELSE 0 END), 0) AS incomplete,
           COALESCE(SUM(CASE WHEN is_late = 1 THEN 1 ELSE 0 END), 0) AS late,
           ROUND(COALESCE(SUM(
             CASE
               WHEN check_in_time IS NOT NULL AND check_out_time IS NOT NULL
                 THEN (julianday(check_out_time) - julianday(check_in_time)) * 24.0
               ELSE 0
             END
           ), 0), 2) AS total_working_hours
         FROM attendance
         ${whereSql}
         GROUP BY date
         ORDER BY date DESC`
      ).all(...params);

      const empConditions = ["u.role = 'employee'"];
      const empParams: Array<string | number> = [];
      if (typeof filters.userId === "number") {
        empConditions.push("u.id = ?");
        empParams.push(filters.userId);
      }

      const byEmployee = getStatement(
        `SELECT
           u.id AS user_id,
           u.name,
           u.employee_code,
           COUNT(a.id) AS recorded_days,
           COALESCE(SUM(CASE WHEN a.check_in_time IS NOT NULL AND a.check_out_time IS NOT NULL THEN 1 ELSE 0 END), 0) AS present_days,
           COALESCE(SUM(CASE WHEN a.check_in_time IS NOT NULL AND a.check_out_time IS NULL THEN 1 ELSE 0 END), 0) AS incomplete_days,
           COALESCE(SUM(CASE WHEN a.is_late = 1 THEN 1 ELSE 0 END), 0) AS late_days,
           ROUND(COALESCE(SUM(
             CASE
               WHEN a.check_in_time IS NOT NULL AND a.check_out_time IS NOT NULL
                 THEN (julianday(a.check_out_time) - julianday(a.check_in_time)) * 24.0
               ELSE 0
             END
           ), 0), 2) AS total_working_hours
         FROM users u
         LEFT JOIN attendance a
           ON a.user_id = u.id AND a.date >= ? AND a.date <= ?
         WHERE ${empConditions.join(" AND ")}
         GROUP BY u.id
         ORDER BY u.id ASC`
      ).all(filters.fromDate, filters.toDate, ...empParams);

      return { summary, daily, by_employee: byEmployee };
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  getEmployeePerformance(filters: {
    fromDate: string;
    toDate: string;
    employeeId?: number;
  }): EmployeePerformanceRow[] {
    const empWhere =
      typeof filters.employeeId === "number"
        ? "WHERE u.role = 'employee' AND u.id = ?"
        : "WHERE u.role = 'employee'";
    const baseParams: Array<string | number> = [];

    try {
      const employees = getStatement(
        `SELECT id, name, employee_code, designation, is_active
         FROM users u
         ${empWhere}
         ORDER BY u.id ASC`
      ).all(
        ...(typeof filters.employeeId === "number" ? [filters.employeeId] : baseParams)
      ) as Array<{
        id: number;
        name: string;
        employee_code: string | null;
        designation: string | null;
        is_active: number;
      }>;

      const taskStmt = getStatement(
        `SELECT
           COUNT(*) AS total_tasks,
           COALESCE(SUM(CASE WHEN status IN ('assigned', 'accepted') THEN 1 ELSE 0 END), 0) AS pending_tasks,
           COALESCE(SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END), 0) AS in_progress_tasks,
           COALESCE(SUM(CASE WHEN status = 'submitted' THEN 1 ELSE 0 END), 0) AS submitted_tasks,
           COALESCE(SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END), 0) AS approved_tasks,
           COALESCE(SUM(CASE WHEN status NOT IN ('submitted', 'approved') AND datetime(due_at) < datetime('now') THEN 1 ELSE 0 END), 0) AS overdue_tasks
         FROM tasks
         WHERE assigned_to = ?
           AND date(start_date) >= date(?)
           AND date(start_date) <= date(?)`
      );

      const rejStmt = getStatement(
        `SELECT
           COALESCE(SUM(CASE WHEN status = 'rejection_requested' THEN 1 ELSE 0 END), 0) AS rejection_requests,
           COALESCE(SUM(CASE WHEN status = 'rejection_approved' THEN 1 ELSE 0 END), 0) AS approved_rejections
         FROM task_updates
         WHERE user_id = ?
           AND date(created_at) >= date(?)
           AND date(created_at) <= date(?)`
      );

      const attStmt = getStatement(
        `SELECT
           COUNT(*) AS attendance_days,
           COALESCE(SUM(CASE WHEN check_in_time IS NOT NULL AND check_out_time IS NOT NULL THEN 1 ELSE 0 END), 0) AS present_days,
           COALESCE(SUM(CASE WHEN check_in_time IS NOT NULL AND check_out_time IS NULL THEN 1 ELSE 0 END), 0) AS incomplete_days,
           COALESCE(SUM(CASE WHEN is_late = 1 THEN 1 ELSE 0 END), 0) AS late_days,
           ROUND(COALESCE(SUM(
             CASE
               WHEN check_in_time IS NOT NULL AND check_out_time IS NOT NULL
                 THEN (julianday(check_out_time) - julianday(check_in_time)) * 24.0
               ELSE 0
             END
           ), 0), 2) AS total_working_hours
         FROM attendance
         WHERE user_id = ?
           AND date >= ?
           AND date <= ?`
      );

      const issueStmt = getStatement(
        `SELECT
           COUNT(*) AS assigned_issues,
           COALESCE(SUM(CASE WHEN status IN ('completed', 'resolved', 'closed') THEN 1 ELSE 0 END), 0) AS completed_issues
         FROM issues
         WHERE assigned_to = ?
           AND date(created_at) >= date(?)
           AND date(created_at) <= date(?)`
      );

      return employees.map((emp) => {
        const t = taskStmt.get(emp.id, filters.fromDate, filters.toDate) as Record<string, number>;
        const r = rejStmt.get(emp.id, filters.fromDate, filters.toDate) as Record<string, number>;
        const a = attStmt.get(emp.id, filters.fromDate, filters.toDate) as Record<string, number>;
        const i = issueStmt.get(emp.id, filters.fromDate, filters.toDate) as Record<string, number>;
        return {
          ...emp,
          total_tasks: t.total_tasks,
          pending_tasks: t.pending_tasks,
          in_progress_tasks: t.in_progress_tasks,
          submitted_tasks: t.submitted_tasks,
          approved_tasks: t.approved_tasks,
          overdue_tasks: t.overdue_tasks,
          rejection_requests: r.rejection_requests,
          approved_rejections: r.approved_rejections,
          attendance_days: a.attendance_days,
          present_days: a.present_days,
          incomplete_days: a.incomplete_days,
          late_days: a.late_days,
          total_working_hours: a.total_working_hours,
          assigned_issues: i.assigned_issues,
          completed_issues: i.completed_issues,
        };
      });
    } catch (error) {
      throw mapSqliteError(error);
    }
  },
};
