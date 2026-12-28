import { mapSqliteError } from "../db/errors";
import {
  deleteById,
  findMany,
  findOne,
  insertRow,
} from "../db/queryHelpers";
import { getStatement } from "../db/statements";
import type { AnnouncementRow, AnnouncementTargetType } from "../db/types";

const TABLE = "announcements";

export interface AnnouncementListFilter {
  search?: string;
  targetType?: AnnouncementTargetType;
  fromDate?: string;
  toDate?: string;
  page: number;
  limit: number;
}

export const announcementRepository = {
  create(data: Omit<AnnouncementRow, "id" | "created_at">): number {
    return insertRow(TABLE, data);
  },

  findById(id: number): AnnouncementRow | undefined {
    return findOne<AnnouncementRow>(TABLE, { id });
  },

  findAll(): AnnouncementRow[] {
    return findMany<AnnouncementRow>(TABLE, {
      orderBy: { column: "created_at", direction: "DESC" },
    });
  },

  findFiltered(filter: AnnouncementListFilter): {
    items: AnnouncementRow[];
    total: number;
  } {
    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (filter.search) {
      conditions.push("title LIKE ?");
      params.push(`%${filter.search}%`);
    }

    if (filter.targetType) {
      conditions.push("target_type = ?");
      params.push(filter.targetType);
    }

    if (filter.fromDate) {
      conditions.push("date(created_at) >= date(?)");
      params.push(filter.fromDate);
    }

    if (filter.toDate) {
      conditions.push("date(created_at) <= date(?)");
      params.push(filter.toDate);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const offset = (filter.page - 1) * filter.limit;

    try {
      const countRow = getStatement(
        `SELECT COUNT(*) AS total FROM ${TABLE} ${whereSql}`
      ).get(...params) as { total: number };

      const items = getStatement(
        `SELECT * FROM ${TABLE} ${whereSql} ORDER BY datetime(created_at) DESC, id DESC LIMIT ? OFFSET ?`
      ).all(...params, filter.limit, offset) as AnnouncementRow[];

      return { items, total: countRow.total };
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  findForEmployee(
    employeeId: number,
    page: number,
    limit: number
  ): { items: AnnouncementRow[]; total: number } {
    const whereSql =
      "WHERE target_type = 'all' OR (target_type = 'individual' AND target_id = ?)";
    const offset = (page - 1) * limit;

    try {
      const countRow = getStatement(
        `SELECT COUNT(*) AS total FROM ${TABLE} ${whereSql}`
      ).get(employeeId) as { total: number };

      const items = getStatement(
        `SELECT * FROM ${TABLE} ${whereSql} ORDER BY datetime(created_at) DESC, id DESC LIMIT ? OFFSET ?`
      ).all(employeeId, limit, offset) as AnnouncementRow[];

      return { items, total: countRow.total };
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  deleteById(id: number): number {
    return deleteById(TABLE, id);
  },
};
