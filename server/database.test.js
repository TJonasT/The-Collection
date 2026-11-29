import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { databaseHealth, openDatabase } from "./database.js";

const temporaryDirectories = [];

afterEach(() => {
  while (temporaryDirectories.length) {
    rmSync(temporaryDirectories.pop(), { recursive: true, force: true });
  }
});

function testDatabase() {
  const directory = mkdtempSync(path.join(os.tmpdir(), "leo-db-"));
  temporaryDirectories.push(directory);
  return openDatabase(path.join(directory, "test.sqlite"));
}

describe("relational database", () => {
  it("runs migrations and exposes every planned data table", () => {
    const database = testDatabase();
    const tables = database
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all()
      .map(({ name }) => name);

    expect(databaseHealth(database)).toBe(true);
    expect(tables).toEqual(expect.arrayContaining([
      "users",
      "sessions",
      "collection_items",
      "pack_states",
      "tournaments",
      "matches",
      "match_players",
      "match_bouts",
      "score_events",
      "schema_migrations",
    ]));
    database.close();
  });

  it("enforces ownership relationships", () => {
    const database = testDatabase();

    expect(() => {
      database.prepare(`
        INSERT INTO collection_items (user_id, card_id, rarity, quantity)
        VALUES ('missing-user', 'hoshoryu', 'common', 1)
      `).run();
    }).toThrow(/FOREIGN KEY constraint failed/);
    database.close();
  });

  it("keeps future score entries idempotent", () => {
    const database = testDatabase();
    database.prepare(`
      INSERT INTO users (id, username, normalized_username, display_name, password_hash)
      VALUES ('user-1', 'Jonas', 'jonas', 'Jonas', 'test-hash')
    `).run();
    const addScore = database.prepare(`
      INSERT INTO score_events
        (id, user_id, source_type, source_id, category, amount)
      VALUES (?, 'user-1', 'match', 'match-1', 'ranking', 3)
    `);

    addScore.run("score-1");
    expect(() => addScore.run("score-2")).toThrow(/UNIQUE constraint failed/);
    database.close();
  });
});
