/**
 * Applies pending SQL migrations from ./drizzle to DATABASE_URL.
 * Run by the deploy pipeline before a new version goes live.
 */
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url || url.startsWith("pglite://")) {
    console.log("DATABASE_URL is not a Postgres URL; PGlite migrates itself. Nothing to do.");
    return;
  }
  const client = postgres(url, { max: 1 });
  try {
    await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
    console.log("Migrations applied.");
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
