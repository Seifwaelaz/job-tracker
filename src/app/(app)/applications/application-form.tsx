"use client";

import Link from "next/link";
import { useActionState } from "react";
import { APPLICATION_STATUSES, STATUS_META } from "@/lib/status";
import { Field, FieldError, Select, TextArea, buttonStyles } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import type { ApplicationFormState } from "./actions";

type Defaults = Partial<Record<string, string | number | null>>;

export function ApplicationForm({
  action,
  defaults = {},
  submitLabel,
  cancelHref,
}: {
  action: (state: ApplicationFormState, formData: FormData) => Promise<ApplicationFormState>;
  defaults?: Defaults;
  submitLabel: string;
  cancelHref: string;
}) {
  const [state, formAction] = useActionState(action, {});
  // After a failed submit, show what the user typed rather than the original values.
  const value = (key: string) => state.values?.[key] ?? defaults[key]?.toString() ?? "";
  const err = (key: string) => state.errors?.[key];

  return (
    <form action={formAction} className="grid grid-cols-1 gap-5 sm:grid-cols-2" noValidate>
      <FieldError message={err("_form")} />
      <Field
        label="Company"
        name="company"
        required
        defaultValue={value("company")}
        error={err("company")}
      />
      <Field label="Role" name="role" required defaultValue={value("role")} error={err("role")} />
      <Select label="Status" name="status" defaultValue={value("status") || "wishlist"}>
        {APPLICATION_STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_META[s].label}
          </option>
        ))}
      </Select>
      <Field
        label="Applied on"
        name="appliedOn"
        type="date"
        defaultValue={value("appliedOn")}
        error={err("appliedOn")}
      />
      <Field
        label="Job posting URL"
        name="url"
        type="url"
        placeholder="https://"
        defaultValue={value("url")}
        error={err("url")}
        className="sm:col-span-2"
      />
      <Field
        label="Location"
        name="location"
        placeholder="Remote, Cairo, Berlin…"
        defaultValue={value("location")}
        error={err("location")}
        className="sm:col-span-2"
      />
      <Field
        label="Salary min"
        name="salaryMin"
        type="number"
        min={0}
        inputMode="numeric"
        defaultValue={value("salaryMin")}
        error={err("salaryMin")}
      />
      <Field
        label="Salary max"
        name="salaryMax"
        type="number"
        min={0}
        inputMode="numeric"
        defaultValue={value("salaryMax")}
        error={err("salaryMax")}
      />
      <TextArea
        label="Notes"
        name="notes"
        rows={5}
        defaultValue={value("notes")}
        error={err("notes")}
        className="sm:col-span-2"
      />
      <div className="flex justify-end gap-3 sm:col-span-2">
        <Link href={cancelHref} className={buttonStyles.secondary}>
          Cancel
        </Link>
        <SubmitButton pendingText="Saving…">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
