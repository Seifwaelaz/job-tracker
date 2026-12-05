import "server-only";
import { io } from "next/cache";
import { createDatabase, DEFAULT_DATABASE_URL, type Database } from "./client";

export type { Database } from "./client";

// Cache the connection on globalThis so dev hot-reloads don't open new pools.
const globalForDb = globalThis as unknown as { __db?: Promise<Database> };

/**
 * The app's database accessor. `await io()` tells Next.js (Cache Components)
 * that request-time I/O follows, so database reads are never baked into a
 * prerendered static shell. It also matters for PGlite, whose WASM engine reads
 * the clock synchronously.
 */
export async function getDb(): Promise<Database> {
  await io();
  if (!process.env.DATABASE_URL && process.env.VERCEL) {
    // The PGlite fallback needs a writable disk; fail loudly instead of half-working.
    throw new Error("DATABASE_URL is not set. Connect a Postgres database (e.g. Neon) in Vercel.");
  }
  globalForDb.__db ??= createDatabase(process.env.DATABASE_URL || DEFAULT_DATABASE_URL);
  return globalForDb.__db;
}
