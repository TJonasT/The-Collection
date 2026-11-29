import { openDatabase } from "./database.js";

const database = openDatabase();
const migrations = database
  .prepare("SELECT name, applied_at AS appliedAt FROM schema_migrations ORDER BY name")
  .all();

database.close();
console.log(`Database ready. ${migrations.length} migration(s) applied.`);
