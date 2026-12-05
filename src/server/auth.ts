import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/server/db";
import * as usersRepo from "@/server/repositories/users";

export const SESSION_COOKIE = "session";

/** Issues a session for `userId` and sets the cookie. Call from a Server Action. */
export async function startSession(userId: string): Promise<void> {
  const db = await getDb();
  const { token, expiresAt } = await usersRepo.createSession(db, userId);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await usersRepo.deleteSession(await getDb(), token);
  store.delete(SESSION_COOKIE);
}

/**
 * The authoritative auth check: validates the cookie against the sessions table.
 * Memoized per render so layouts and pages share one lookup.
 */
export const getCurrentUser = cache(async (): Promise<usersRepo.PublicUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return usersRepo.getUserBySessionToken(await getDb(), token);
});

/** Use in protected pages and actions; redirects to /login when unauthenticated. */
export async function requireUser(): Promise<usersRepo.PublicUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
