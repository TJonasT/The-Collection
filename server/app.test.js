import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { createApp } from "./app.js";
import { openDatabase } from "./database.js";

const temporaryDirectories = [];

afterEach(() => {
  while (temporaryDirectories.length) {
    rmSync(temporaryDirectories.pop(), { recursive: true, force: true });
  }
});

describe("server", () => {
  it("reports that the relational database is connected", async () => {
    const directory = mkdtempSync(path.join(os.tmpdir(), "leo-api-"));
    temporaryDirectories.push(directory);
    const database = openDatabase(path.join(directory, "test.sqlite"));
    const app = await createApp({ database, logger: false, serveFrontend: false });

    const response = await app.inject({ method: "GET", url: "/api/health" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok", database: "connected" });
    await app.close();
    database.close();
  });
});
