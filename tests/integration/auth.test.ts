import { beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import type { Database } from "@/server/db/client";
import { sessions } from "@/server/db/schema";
import {
  EmailTakenError,
  createSession,
  createUser,
  deleteSession,
  getUserBySessionToken,
  verifyCredentials,
} from "@/server/repositories/users";
import { testDatabase } from "./helpers";

let db: Database;

beforeAll(async () => {
  db = await testDatabase();
});

describe("users & sessions", () => {
  it("never stores the plaintext password", async () => {
    const user = await createUser(db, {
      name: "Ada",
      email: "ada@example.com",
      password: "s3cretpass",
    });
    const row = await db.query.users.findFirst({ where: (u, { eq }) => eq(u.id, user.id) });
    expect(row?.passwordHash).not.toContain("s3cretpass");
    expect(row?.passwordHash).toMatch(/^\$2[aby]\$12\$/);
  });

  it("rejects duplicate emails regardless of case", async () => {
    await createUser(db, { name: "A", email: "dup@example.com", password: "password1" });
    await expect(
      createUser(db, { name: "B", email: "DUP@Example.com", password: "password1" }),
    ).rejects.toBeInstanceOf(EmailTakenError);
  });

  it("verifies credentials", async () => {
    await createUser(db, { name: "C", email: "c@example.com", password: "correct-horse1" });
    expect(await verifyCredentials(db, "C@example.com", "correct-horse1")).toMatchObject({
      email: "c@example.com",
    });
    expect(await verifyCredentials(db, "c@example.com", "wrong")).toBeNull();
    expect(await verifyCredentials(db, "nobody@example.com", "whatever")).toBeNull();
  });

  it("stores only a hash of the session token and supports logout", async () => {
    const user = await createUser(db, {
      name: "D",
      email: "d@example.com",
      password: "password1",
    });
    const { token } = await createSession(db, user.id);

    const stored = await db.select().from(sessions).where(eq(sessions.userId, user.id));
    expect(stored[0].id).not.toBe(token);
    expect(await getUserBySessionToken(db, token)).toMatchObject({ id: user.id });

    await deleteSession(db, token);
    expect(await getUserBySessionToken(db, token)).toBeNull();
  });

  it("rejects expired sessions", async () => {
    const user = await createUser(db, {
      name: "E",
      email: "e@example.com",
      password: "password1",
    });
    const { token } = await createSession(db, user.id);
    await db
      .update(sessions)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(sessions.userId, user.id));
    expect(await getUserBySessionToken(db, token)).toBeNull();
  });
});
