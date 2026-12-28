import { DatabaseError, mapSqliteError } from "./errors";
import { getStatement } from "./statements";

const SAFE_IDENTIFIER = /^[a-z_][a-z0-9_]*$/i;

export type WhereClause = Record<string, string | number | null>;
export type RowData = Record<string, string | number | null>;

export interface FindManyOptions {
  where?: WhereClause;
  columns?: string[];
  orderBy?: { column: string; direction?: "ASC" | "DESC" };
  limit?: number;
  offset?: number;
}

function assertSafeIdentifier(name: string): string {
  if (!SAFE_IDENTIFIER.test(name)) {
    throw new DatabaseError(
      "INVALID_OPERATION",
      `Invalid SQL identifier: ${name}`,
      400
    );
  }
  return name;
}

function buildWhere(where?: WhereClause): { sql: string; values: Array<string | number> } {
  if (!where) {
    return { sql: "", values: [] };
  }

  const keys = Object.keys(where);
  if (keys.length === 0) {
    return { sql: "", values: [] };
  }

  const conditions: string[] = [];
  const values: Array<string | number> = [];

  for (const key of keys) {
    const col = assertSafeIdentifier(key);
    const val = where[key];
    if (val === null) {
      conditions.push(`${col} IS NULL`);
    } else {
      conditions.push(`${col} = ?`);
      values.push(val);
    }
  }

  return {
    sql: ` WHERE ${conditions.join(" AND ")}`,
    values,
  };
}

function buildColumns(columns?: string[]): string {
  if (!columns || columns.length === 0) {
    return "*";
  }
  return columns.map(assertSafeIdentifier).join(", ");
}

export function insertRow(table: string, data: RowData): number {
  const safeTable = assertSafeIdentifier(table);
  const keys = Object.keys(data);
  if (keys.length === 0) {
    throw new DatabaseError(
      "INVALID_OPERATION",
      "Cannot insert a record with no fields.",
      400
    );
  }

  const columns = keys.map(assertSafeIdentifier).join(", ");
  const placeholders = keys.map(() => "?").join(", ");
  const values = keys.map((key) => data[key]);

  try {
    const stmt = getStatement(
      `INSERT INTO ${safeTable} (${columns}) VALUES (${placeholders})`
    );
    const info = stmt.run(...values);
    return Number(info.lastInsertRowid);
  } catch (error) {
    throw mapSqliteError(error);
  }
}

export function findOne<T>(
  table: string,
  where: WhereClause,
  columns?: string[]
): T | undefined {
  const safeTable = assertSafeIdentifier(table);
  const safeColumns = buildColumns(columns);
  const { sql: whereSql, values } = buildWhere(where);

  try {
    const stmt = getStatement(
      `SELECT ${safeColumns} FROM ${safeTable}${whereSql} LIMIT 1`
    );
    return stmt.get(...values) as T | undefined;
  } catch (error) {
    throw mapSqliteError(error);
  }
}

export function findMany<T>(
  table: string,
  options: FindManyOptions = {}
): T[] {
  const safeTable = assertSafeIdentifier(table);
  const safeColumns = buildColumns(options.columns);
  const { sql: whereSql, values } = buildWhere(options.where);

  let orderSql = "";
  if (options.orderBy) {
    const col = assertSafeIdentifier(options.orderBy.column);
    const dir = options.orderBy.direction === "DESC" ? "DESC" : "ASC";
    orderSql = ` ORDER BY ${col} ${dir}`;
  }

  let limitSql = "";
  const extraValues: Array<string | number> = [];
  if (typeof options.limit === "number") {
    limitSql += " LIMIT ?";
    extraValues.push(options.limit);
    if (typeof options.offset === "number") {
      limitSql += " OFFSET ?";
      extraValues.push(options.offset);
    }
  }

  try {
    const stmt = getStatement(
      `SELECT ${safeColumns} FROM ${safeTable}${whereSql}${orderSql}${limitSql}`
    );
    return stmt.all(...values, ...extraValues) as T[];
  } catch (error) {
    throw mapSqliteError(error);
  }
}

export function updateById(
  table: string,
  id: number,
  data: RowData
): number {
  const safeTable = assertSafeIdentifier(table);
  const keys = Object.keys(data);
  if (keys.length === 0) {
    throw new DatabaseError(
      "INVALID_OPERATION",
      "Cannot update a record with no fields.",
      400
    );
  }

  const assignments = keys.map((key) => `${assertSafeIdentifier(key)} = ?`).join(", ");
  const values = keys.map((key) => data[key]);

  try {
    const stmt = getStatement(
      `UPDATE ${safeTable} SET ${assignments} WHERE id = ?`
    );
    return stmt.run(...values, id).changes;
  } catch (error) {
    throw mapSqliteError(error);
  }
}

export function deleteById(table: string, id: number): number {
  const safeTable = assertSafeIdentifier(table);
  try {
    const stmt = getStatement(`DELETE FROM ${safeTable} WHERE id = ?`);
    return stmt.run(id).changes;
  } catch (error) {
    throw mapSqliteError(error);
  }
}

export function exists(table: string, where: WhereClause): boolean {
  const safeTable = assertSafeIdentifier(table);
  const { sql: whereSql, values } = buildWhere(where);

  try {
    const stmt = getStatement(
      `SELECT 1 AS found FROM ${safeTable}${whereSql} LIMIT 1`
    );
    return stmt.get(...values) !== undefined;
  } catch (error) {
    throw mapSqliteError(error);
  }
}
