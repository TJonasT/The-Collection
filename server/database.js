import Database from "better-sqlite3";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const serverDirectory = path.dirname(fileURLToPath(import.meta.url));
const migrationsDirectory = path.join(serverDirectory, "migrations");

function migrationFiles() {
  return readdirSync(migrationsDirectory)
    .filter((file) => file.endsWith(".sql"))
    .sort();
}

export function migrate(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const applied = new Set(
    database.prepare("SELECT name FROM schema_migrations").all().map(({ name }) => name),
  );
  const recordMigration = database.prepare(
    "INSERT INTO schema_migrations (name) VALUES (?)",
  );

  for (const file of migrationFiles()) {
    if (applied.has(file)) continue;

    const sql = readFileSync(path.join(migrationsDirectory, file), "utf8");
    database.transaction(() => {
      database.exec(sql);
      recordMigration.run(file);
    })();
  }
}

export function openDatabase(databasePath = process.env.DATABASE_PATH || "data/leo.sqlite") {
  const resolvedPath = path.resolve(databasePath);
  mkdirSync(path.dirname(resolvedPath), { recursive: true });

  const database = new Database(resolvedPath);
  database.pragma("foreign_keys = ON");
  database.pragma("journal_mode = WAL");
  database.pragma("busy_timeout = 5000");
  migrate(database);
  return database;
}

export function databaseHealth(database) {
  return database.prepare("SELECT 1 AS healthy").get().healthy === 1;
}
