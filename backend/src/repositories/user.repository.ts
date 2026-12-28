import {
  deleteById,
  exists,
  findMany,
  findOne,
  insertRow,
  updateById,
  type WhereClause,
} from "../db/queryHelpers";
import type { UserRow } from "../db/types";

const TABLE = "users";

export const userRepository = {
  create(data: Omit<UserRow, "id" | "is_active"> & { is_active?: number }): number {
    return insertRow(TABLE, {
      ...data,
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

  updateById(id: number, data: Partial<Omit<UserRow, "id">>): number {
    return updateById(TABLE, id, data);
  },

  deleteById(id: number): number {
    return deleteById(TABLE, id);
  },

  existsByEmail(email: string): boolean {
    return exists(TABLE, { email });
  },
};
