import { mapSqliteError } from "../db/errors";
import {
  deleteById,
  exists,
  findMany,
  findOne,
  insertRow,
  updateById,
  type WhereClause,
} from "../db/queryHelpers";
import { getStatement } from "../db/statements";
import type { AttendanceRow, TaskRow } from "../db/types";

const TABLE = "attendance";

export interface AttendanceListFilter {
  userId?: number;
  date?: string;
  fromDate?: string;
  toDate?: string;
  isLate?: boolean;
  page: number;
  limit: number;
}

export const attendanceRepository = {
  create(
    data: Partial<Omit<AttendanceRow, "id" | "user_id" | "date">> & {
      user_id: number;
      date: string;
    }
  ): number {
    return insertRow(TABLE, {
      is_late: 0,
      ...data,
    });
  },

  findById(id: number): AttendanceRow | undefined {
    return findOne<AttendanceRow>(TABLE, { id });
  },

  findByUserAndDate(userId: number, date: string): AttendanceRow | undefined {
    return findOne<AttendanceRow>(TABLE, { user_id: userId, date });
  },

  findByUser(userId: number): AttendanceRow[] {
    return findMany<AttendanceRow>(TABLE, {
      where: { user_id: userId },
      orderBy: { column: "date", direction: "DESC" },
    });
  },

  findAll(filters: WhereClause = {}): AttendanceRow[] {
    return findMany<AttendanceRow>(TABLE, {
      where: filters,
      orderBy: { column: "date", direction: "DESC" },
    });
  },

  findFiltered(filter: AttendanceListFilter): {
    items: AttendanceRow[];
    total: number;
  } {
    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (typeof filter.userId === "number") {
      conditions.push("user_id = ?");
      params.push(filter.userId);
    }

    if (filter.date) {
      conditions.push("date = ?");
      params.push(filter.date);
    }

    if (filter.fromDate) {
      conditions.push("date >= ?");
      params.push(filter.fromDate);
    }

    if (filter.toDate) {
      conditions.push("date <= ?");
      params.push(filter.toDate);
    }

    if (typeof filter.isLate === "boolean") {
      conditions.push("is_late = ?");
      params.push(filter.isLate ? 1 : 0);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const offset = (filter.page - 1) * filter.limit;

    try {
      const countRow = getStatement(
        `SELECT COUNT(*) AS total FROM ${TABLE} ${whereSql}`
      ).get(...params) as { total: number };

      const items = getStatement(
        `SELECT * FROM ${TABLE} ${whereSql} ORDER BY date DESC, id DESC LIMIT ? OFFSET ?`
      ).all(...params, filter.limit, offset) as AttendanceRow[];

      return { items, total: countRow.total };
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  /**
   * Returns active (not yet submitted/approved/rejected) tasks assigned to the
   * employee whose start_date is on or before the given YYYY-MM-DD date.
   * Sundays are included.
   */
  findActiveTasksForDate(userId: number, dateStr: string): TaskRow[] {
    try {
      return getStatement(
        `SELECT * FROM tasks
         WHERE assigned_to = ?
           AND status IN ('assigned', 'accepted', 'in_progress')
           AND date(start_date) <= date(?)
         ORDER BY id ASC`
      ).all(userId, dateStr) as TaskRow[];
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  updateById(id: number, data: Partial<Omit<AttendanceRow, "id">>): number {
    return updateById(TABLE, id, data);
  },

  deleteById(id: number): number {
    return deleteById(TABLE, id);
  },

  existsForUserAndDate(userId: number, date: string): boolean {
    return exists(TABLE, { user_id: userId, date });
  },
};
