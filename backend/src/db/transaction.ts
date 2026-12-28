import { mapSqliteError } from "./errors";
import { db } from "./index";

/**
 * Executes multiple database operations atomically inside a SQLite transaction.
 * If any step throws, all changes are rolled back and the error is mapped to a
 * safe DatabaseError (or re-thrown if it is already an application error).
 */
export function runInTransaction<T>(fn: () => T): T {
  const tx = db.transaction(fn);
  try {
    return tx();
  } catch (error) {
    if (error instanceof Error && error.name !== "SqliteError") {
      throw error;
    }
    throw mapSqliteError(error);
  }
}
