import fs from "fs";
import path from "path";

import Database from "better-sqlite3";

import { env } from "../config/env";

const dbPath = path.resolve(env.DATABASE_PATH);
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new Database(dbPath);

// Enforce referential integrity and improve concurrency on SQLite
db.pragma("foreign_keys = ON");
db.pragma("journal_mode = WAL");
db.pragma("busy_timeout = 5000");

export function closeDatabase(): void {
  db.close();
}
