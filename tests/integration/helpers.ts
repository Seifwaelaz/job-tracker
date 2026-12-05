import { createDatabase, type Database } from "@/server/db/client";
import { createUser } from "@/server/repositories/users";
import { applicationInputSchema, type ApplicationInput } from "@/lib/validation";

/** Fresh, fully migrated in-memory Postgres per test file. */
export function testDatabase(): Promise<Database> {
  return createDatabase("pglite://memory");
}

let counter = 0;
export function makeUser(db: Database) {
  counter += 1;
  return createUser(db, {
    name: `User ${counter}`,
    email: `user${counter}-${Date.now()}@example.com`,
    password: "password123",
  });
}

export function input(overrides: Partial<Record<keyof ApplicationInput, unknown>> = {}) {
  return applicationInputSchema.parse({ company: "Acme", role: "Junior Engineer", ...overrides });
}
