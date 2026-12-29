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
import type { UserRow } from "../db/types";

const TABLE = "users";

export type EmployeeSortField =
  | "id"
  | "name"
  | "employee_code"
  | "email"
  | "designation"
  | "is_active";

export interface EmployeeListQuery {
  search?: string;
  designation?: string;
  isActive?: boolean;
  sortBy: EmployeeSortField;
  sortOrder: "ASC" | "DESC";
  page: number;
  limit: number;
}

const ALLOWED_SORT_COLUMNS: Record<EmployeeSortField, string> = {
  id: "id",
  name: "name",
  employee_code: "employee_code",
  email: "email",
  designation: "designation",
  is_active: "is_active",
};

export const userRepository = {
  create(
    data: Omit<UserRow, "id" | "is_active" | "must_change_password"> & {
      is_active?: number;
      must_change_password?: number;
    }
  ): number {
    return insertRow(TABLE, {
      ...data,
      must_change_password: data.must_change_password ?? 0,
      is_active: data.is_active ?? 1,
    });
  },

  findById(id: number): UserRow | undefined {
    return findOne<UserRow>(TABLE, { id });
  },

  findByEmail(email: string): UserRow | undefined {
    return findOne<UserRow>(TABLE, { email });
  },

  findByEmployeeCode(employeeCode: string): UserRow | undefined {
    return findOne<UserRow>(TABLE, { employee_code: employeeCode });
  },

  findAll(filters: WhereClause = {}): UserRow[] {
    return findMany<UserRow>(TABLE, {
      where: filters,
      orderBy: { column: "id", direction: "ASC" },
    });
  },

  findEmployeesPaginated(query: EmployeeListQuery): {
    items: UserRow[];
    total: number;
  } {
    const conditions: string[] = ["role = ?"];
    const params: Array<string | number> = ["employee"];

    if (query.search) {
      const pattern = `%${query.search}%`;
      conditions.push("(name LIKE ? OR employee_code LIKE ? OR email LIKE ?)");
      params.push(pattern, pattern, pattern);
    }

    if (query.designation) {
      conditions.push("designation = ?");
      params.push(query.designation);
    }

    if (typeof query.isActive === "boolean") {
      conditions.push("is_active = ?");
      params.push(query.isActive ? 1 : 0);
    }

    const whereSql = `WHERE ${conditions.join(" AND ")}`;
    const sortCol = ALLOWED_SORT_COLUMNS[query.sortBy] ?? "id";
    const sortDir = query.sortOrder === "DESC" ? "DESC" : "ASC";
    const offset = (query.page - 1) * query.limit;

    try {
      const countRow = getStatement(
        `SELECT COUNT(*) AS total FROM ${TABLE} ${whereSql}`
      ).get(...params) as { total: number };

      const items = getStatement(
        `SELECT * FROM ${TABLE} ${whereSql} ORDER BY ${sortCol} ${sortDir} LIMIT ? OFFSET ?`
      ).all(...params, query.limit, offset) as UserRow[];

      return { items, total: countRow.total };
    } catch (error) {
      throw mapSqliteError(error);
    }
  },

  updateById(id: number, data: Partial<Omit<UserRow, "id">>): number {
    return updateById(TABLE, id, data);
  },

  deleteById(id: number): number {
    return deleteById(TABLE, id);
  },

  existsByEmail(email: string): boolean {
    return exists(TABLE, { email });
  },

  existsByEmployeeCode(employeeCode: string): boolean {
    return exists(TABLE, { employee_code: employeeCode });
  },
};
