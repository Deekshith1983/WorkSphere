import type { Statement } from "better-sqlite3";

import { db } from "./index";

const statementCache = new Map<string, Statement>();

/**
 * Returns a cached prepared statement for the given SQL string so repeated
 * queries reuse the compiled statement on the shared SQLite connection.
 */
export function getStatement(sql: string): Statement {
  const existing = statementCache.get(sql);
  if (existing) {
    return existing;
  }

  const compiled = db.prepare(sql);
  statementCache.set(sql, compiled);
  return compiled;
}

export function clearStatementCache(): void {
  statementCache.clear();
}

export function getStatementCacheSize(): number {
  return statementCache.size;
}
