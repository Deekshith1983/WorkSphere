export type DatabaseErrorCode =
  | "UNIQUE_CONSTRAINT"
  | "FOREIGN_KEY_CONSTRAINT"
  | "NOT_NULL_CONSTRAINT"
  | "CHECK_CONSTRAINT"
  | "CONSTRAINT_VIOLATION"
  | "RECORD_NOT_FOUND"
  | "INVALID_OPERATION"
  | "DATABASE_BUSY"
  | "DATABASE_ERROR";

export class DatabaseError extends Error {
  public readonly code: DatabaseErrorCode;
  public readonly statusCode: number;

  constructor(code: DatabaseErrorCode, message: string, statusCode: number) {
    super(message);
    this.name = "DatabaseError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

export function isSqliteError(error: unknown): error is { code: string; message: string } {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "string" &&
    (error as { code: string }).code.startsWith("SQLITE_")
  );
}

export function mapSqliteError(error: unknown): DatabaseError {
  if (error instanceof DatabaseError) {
    return error;
  }

  if (isSqliteError(error)) {
    switch (error.code) {
      case "SQLITE_CONSTRAINT_UNIQUE":
      case "SQLITE_CONSTRAINT_PRIMARYKEY":
        return new DatabaseError(
          "UNIQUE_CONSTRAINT",
          "A record with the same unique value already exists.",
          409
        );
      case "SQLITE_CONSTRAINT_FOREIGNKEY":
        return new DatabaseError(
          "FOREIGN_KEY_CONSTRAINT",
          "Referenced record does not exist or is still in use.",
          409
        );
      case "SQLITE_CONSTRAINT_NOTNULL":
        return new DatabaseError(
          "NOT_NULL_CONSTRAINT",
          "A required database field is missing.",
          400
        );
      case "SQLITE_CONSTRAINT_CHECK":
        return new DatabaseError(
          "CHECK_CONSTRAINT",
          "A provided value violates database validation rules.",
          400
        );
      case "SQLITE_CONSTRAINT":
        return new DatabaseError(
          "CONSTRAINT_VIOLATION",
          "The database operation violated a constraint.",
          400
        );
      case "SQLITE_BUSY":
      case "SQLITE_LOCKED":
        return new DatabaseError(
          "DATABASE_BUSY",
          "Database is temporarily busy. Please try again.",
          503
        );
      default:
        return new DatabaseError(
          "DATABASE_ERROR",
          "A database error occurred.",
          500
        );
    }
  }

  return new DatabaseError(
    "DATABASE_ERROR",
    "An unexpected database error occurred.",
    500
  );
}

export function recordNotFoundError(entity: string): DatabaseError {
  return new DatabaseError("RECORD_NOT_FOUND", `${entity} not found.`, 404);
}
