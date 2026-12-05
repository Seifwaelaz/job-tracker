import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { and, eq, gt, sql } from "drizzle-orm";
import type { Database } from "@/server/db/client";
import { sessions, users } from "@/server/db/schema";

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const BCRYPT_ROUNDS = 12;

export type PublicUser = { id: string; name: string; email: string };

export class EmailTakenError extends Error {
  constructor() {
    super("An account with this email already exists");
  }
}

let dummyHash: Promise<string> | undefined;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createUser(
  db: Database,
  input: { name: string; email: string; password: string },
): Promise<PublicUser> {
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  try {
    const [user] = await db
      .insert(users)
      .values({ name: input.name, email: input.email.toLowerCase(), passwordHash })
      .returning({ id: users.id, name: users.name, email: users.email });
    return user;
  } catch (err) {
    // 23505 = unique_violation (users_email_lower_idx). Drizzle wraps driver errors,
    // so check both the error and its cause.
    const code =
      (err as { code?: string }).code ?? (err as { cause?: { code?: string } }).cause?.code;
    if (code === "23505") throw new EmailTakenError();
    throw err;
  }
}

/** Returns the user when the credentials match, otherwise null. */
export async function verifyCredentials(
  db: Database,
  email: string,
  password: string,
): Promise<PublicUser | null> {
  const [row] = await db
    .select()
    .from(users)
    .where(eq(sql`lower(${users.email})`, email.toLowerCase()))
    .limit(1);

  if (!row) {
    // Hash anyway so response time doesn't reveal whether the email exists.
    dummyHash ??= bcrypt.hash("timing-equalizer", BCRYPT_ROUNDS);
    await bcrypt.compare(password, await dummyHash);
    return null;
  }
  const ok = await bcrypt.compare(password, row.passwordHash);
  return ok ? { id: row.id, name: row.name, email: row.email } : null;
}

/** Creates a session and returns the raw token to put in the cookie. */
export async function createSession(
  db: Database,
  userId: string,
): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt });
  return { token, expiresAt };
}

export async function getUserBySessionToken(
  db: Database,
  token: string,
): Promise<PublicUser | null> {
  const [row] = await db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    // Compare against the database clock (single source of truth across server instances).
    .where(and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, sql`now()`)))
    .limit(1);
  return row ?? null;
}

export async function deleteSession(db: Database, token: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.id, hashToken(token)));
}
