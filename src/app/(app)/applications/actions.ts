"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/server/db";
import { requireUser } from "@/server/auth";
import * as repo from "@/server/repositories/applications";
import { applicationInputSchema, fieldErrors, statusSchema } from "@/lib/validation";

/**
 * Server Actions are public HTTP endpoints, so every action re-checks the session
 * and validates its input; the UI isn't trusted to have done either.
 */

export type ApplicationFormState = {
  errors?: Record<string, string>;
  values?: Record<string, string>;
};

const formValues = (formData: FormData) =>
  Object.fromEntries([...formData].map(([k, v]) => [k, String(v)]));

export async function createApplicationAction(
  _prev: ApplicationFormState,
  formData: FormData,
): Promise<ApplicationFormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = applicationInputSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const created = await repo.createApplication(await getDb(), user.id, parsed.data);
  revalidatePath("/dashboard");
  redirect(`/applications/${created.id}`);
}

export async function updateApplicationAction(
  id: string,
  _prev: ApplicationFormState,
  formData: FormData,
): Promise<ApplicationFormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = applicationInputSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const updated = await repo.updateApplication(await getDb(), user.id, id, parsed.data);
  if (!updated) notFound();
  revalidatePath("/dashboard");
  redirect(`/applications/${id}`);
}

export async function updateStatusAction(id: string, formData: FormData): Promise<void> {
  const user = await requireUser();
  const status = statusSchema.parse(formData.get("status"));
  const updated = await repo.updateStatus(await getDb(), user.id, id, status);
  if (!updated) notFound();
  revalidatePath(`/applications/${id}`);
  revalidatePath("/dashboard");
}

export async function deleteApplicationAction(id: string): Promise<void> {
  const user = await requireUser();
  await repo.deleteApplication(await getDb(), user.id, id);
  revalidatePath("/dashboard");
  redirect("/dashboard");
}
