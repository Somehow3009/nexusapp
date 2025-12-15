import type Database from "@tauri-apps/plugin-sql";
import initSql from "./migrations/001_init.sql?raw";
import seedSql from "./migrations/002_seed.sql?raw";

type Migration = {
  version: number;
  sql: string;
};

const migrations: Migration[] = [
  { version: 1, sql: initSql },
  { version: 2, sql: seedSql },
];

export async function runMigrations(db: Database) {
  await db.execute(
    "CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL)"
  );

  for (const migration of migrations) {
    const existing = await db.select<{ version: number }[]>(
      "SELECT version FROM schema_migrations WHERE version = ?",
      [migration.version]
    );
    if (existing.length === 0) {
      const statements = migration.sql
        .split(";")
        .map((s) => s.trim())
        .filter(Boolean);
      for (const stmt of statements) {
        await db.execute(stmt);
      }
      await db.execute(
        "INSERT INTO schema_migrations (version, applied_at) VALUES (?, datetime('now'))",
        [migration.version]
      );
    }
  }
}
