import {
  deleteById,
  exists,
  findMany,
  findOne,
  insertRow,
  updateById,
  type WhereClause,
} from "../db/queryHelpers";
import type { AttendanceRow } from "../db/types";

const TABLE = "attendance";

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
