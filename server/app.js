import fastifyStatic from "@fastify/static";
import Fastify from "fastify";
import path from "node:path";

import { databaseHealth, openDatabase } from "./database.js";

export async function createApp(options = {}) {
  const app = Fastify({ logger: options.logger ?? true });
  const database = options.database || openDatabase();

  app.decorate("database", database);

  app.addHook("onClose", async () => {
    if (!options.database) database.close();
  });

  app.get("/api/health", async () => ({
    status: "ok",
    database: databaseHealth(database) ? "connected" : "unavailable",
  }));

  if (options.serveFrontend !== false) {
    await app.register(fastifyStatic, {
      root: path.resolve("dist"),
      wildcard: false,
    });

    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith("/api/")) {
        return reply.code(404).send({ error: "Not found" });
      }
      return reply.sendFile("index.html");
    });
  }

  return app;
}
