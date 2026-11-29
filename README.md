# Grand Sumo Selection

A private sumo card collection and three-bout match game. React and Vite provide the interface, while a small Fastify server owns the relational SQLite database and serves the production build.

## Quick start with Docker

```bash
make up
```

Open <http://localhost:8080>. Set a different port when needed:

```bash
APP_PORT=8090 make up
```

Use `make logs` to follow the container and `make down` to stop it. The SQLite file lives in the `app_data` Docker volume, so rebuilding or replacing the application container does not remove it.

## Local development

Node.js 22 is recommended.

```bash
make setup
make dev
```

The Vite development server runs at <http://localhost:5173> and proxies `/api` to the Fastify server on port 3000.

Initialize or update a local database independently with:

```bash
make migrate
```

Before considering a change complete:

```bash
make check
```

## Structure

```text
src/
  components/   Shared UI pieces
  game/         Catalogue, rules, tests, and current browser storage
  pages/        Home, collection, and match screens
  App.jsx       Routes and small shared state boundary
  styles.css    Shared visual system and responsive layout
server/
  migrations/   Ordered relational schema changes
  app.js         Fastify application and health route
  database.js    SQLite connection, pragmas, and migration runner
  server.js      Production entry point
```

`game/rules.js` contains the testable game rules. `game/storage.js` remains the single legacy localStorage boundary so existing browser collections continue to work while authenticated account APIs are added. Fastify serves both `/api` and the built frontend in production; no proxy or separate web server is required.

## Relational database

SQLite is initialized automatically whenever the API starts. The first migration creates normalized tables for:

- users and revocable sessions;
- per-user collection items and pack state;
- tournaments, matches, participants, and individual bouts;
- append-only score events for later ranking or progression points.

Foreign keys are enabled, writes wait briefly on a busy database, and write-ahead logging is used for reliable local concurrency. `GET /api/health` verifies that the API can query the database.

For local development the default file is `data/leo.sqlite`. Override it with `DATABASE_PATH`. Database files and their SQLite journal files are ignored by Git and Docker build context.

## Data and privacy

The relational account schema is now present, but the existing playable UI intentionally continues to use its legacy localStorage saves until login and account migration are implemented together. Match history is still kept for the current browser tab. No existing browser collection is silently copied, changed, or deleted by adding the database.

## Common commands

```bash
make help          # list commands
make dev           # Fastify API and Vite frontend
make migrate       # apply pending SQLite migrations
make check         # lint, tests, production build
make up            # Docker build and start
make down          # Docker stop
make logs          # Docker logs
```
