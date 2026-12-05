import path from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

/**
 * Driver-agnostic database type. Production uses postgres-js against a real
 * Postgres (Neon on Vercel); local dev and tests use PGlite, an in-process
 * WASM build of Postgres, so the app runs with zero setup.
 */
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

const MIGRATIONS_FOLDER = path.join(process.cwd(), "drizzle");

/**
 * Creates a database for a connection string.
 * - `postgres://...` / `postgresql://...` → postgres-js
 * - `pglite://memory`                    → in-memory PGlite (tests, e2e)
 * - `pglite://<dir>`                     → file-backed PGlite (local dev)
 *
 * PGlite databases are migrated automatically; real Postgres is migrated by the
 * deploy pipeline (`npm run db:migrate`) so schema changes are an explicit step.
 */
export async function createDatabase(url: string): Promise<Database> {
  if (url.startsWith("pglite://")) {
    const target = url.slice("pglite://".length);
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    const client = target === "memory" ? new PGlite() : new PGlite(target);
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
    return db as unknown as Database;
  }

  const { default: postgres } = await import("postgres");
  const { drizzle } = await import("drizzle-orm/postgres-js");
  // `prepare: false` keeps us compatible with transaction-mode poolers (Neon/PgBouncer).
  const client = postgres(url, { prepare: false, max: 5 });
  return drizzle(client, { schema }) as unknown as Database;
}

export const DEFAULT_DATABASE_URL = "pglite://.pglite";
