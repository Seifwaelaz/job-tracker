"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/server/db";
import { endSession, startSession } from "@/server/auth";
import { EmailTakenError, createUser, verifyCredentials } from "@/server/repositories/users";
import { fieldErrors, loginSchema, signupSchema } from "@/lib/validation";
import { safeRedirectPath } from "@/lib/safe-redirect";

export type AuthFormState = {
  errors?: Record<string, string>;
  values?: { name?: string; email?: string };
};

export async function signup(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const raw = Object.fromEntries(formData);
  const parsed = signupSchema.safeParse(raw);
  const values = { name: String(raw.name ?? ""), email: String(raw.email ?? "") };
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  try {
    const user = await createUser(await getDb(), parsed.data);
    await startSession(user.id);
  } catch (err) {
    if (err instanceof EmailTakenError) return { errors: { email: err.message }, values };
    throw err;
  }
  redirect("/dashboard");
}

export async function login(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const raw = Object.fromEntries(formData);
  const parsed = loginSchema.safeParse(raw);
  const values = { email: String(raw.email ?? "") };
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const user = await verifyCredentials(await getDb(), parsed.data.email, parsed.data.password);
  // Same message for unknown email and wrong password: don't reveal which accounts exist.
  if (!user) return { errors: { _form: "Invalid email or password" }, values };

  await startSession(user.id);
  redirect(safeRedirectPath(formData.get("next")));
}

export async function logout(): Promise<void> {
  await endSession();
  redirect("/login");
}
