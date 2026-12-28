import fs from "fs";
import path from "path";

import { db } from "./index";

const MIGRATIONS_DIR = path.resolve(__dirname, "migrations");

export function runMigrations(): string[] {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename TEXT PRIMARY KEY,
      applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const applied = new Set<string>(
    db
      .prepare("SELECT filename FROM schema_migrations")
      .all()
      .map((row) => (row as { filename: string }).filename)
  );

  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  const newlyApplied: string[] = [];

  for (const file of files) {
    if (applied.has(file)) continue;

    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf-8");
    // Temporarily disable FK checks outside the transaction so table-rebuild
    // migrations (e.g., updating a CHECK constraint) succeed safely on SQLite.
    db.pragma("foreign_keys = OFF");
    try {
      const apply = db.transaction(() => {
        db.exec(sql);
        db.prepare("INSERT INTO schema_migrations (filename) VALUES (?)").run(file);
      });
      apply();
    } finally {
      db.pragma("foreign_keys = ON");
    }
    newlyApplied.push(file);
  }

  return newlyApplied;
}

if (require.main === module) {
  const applied = runMigrations();
  if (applied.length === 0) {
    console.log("Database is already up to date.");
  } else {
    console.log("Applied migrations:", applied.join(", "));
  }
  db.close();
}
