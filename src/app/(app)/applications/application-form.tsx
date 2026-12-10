"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { APPLICATION_STATUSES, STATUS_META } from "@/lib/status";
import { toIsoDate } from "@/lib/applied-date";
import { Field, FieldError, Select, TextArea, buttonStyles } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import type { ApplicationFormState } from "./actions";

type Defaults = Partial<Record<string, string | number | null>>;

/**
 * "Today" depends on the visitor's clock, so it is only read in the browser (in an
 * effect or an event handler), never while rendering. Without JavaScript the date stays
 * empty and the server fills in today instead.
 */
function fillWithToday(input: HTMLInputElement | null) {
  if (input && !input.value) input.value = toIsoDate(new Date());
}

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

  // Most jobs people add are ones they've already applied to.
  const [status, setStatus] = useState(value("status") || "applied");
  const onWishlist = status === "wishlist";
  const appliedOnRef = useRef<HTMLInputElement>(null);
  const isNew = defaults.status == null;

  useEffect(() => {
    if (isNew) fillWithToday(appliedOnRef.current);
  }, [isNew]);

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
      <Select
        label="Status"
        name="status"
        defaultValue={status}
        onChange={(e) => {
          // Leaving the wishlist means you've just applied.
          if (onWishlist && e.target.value !== "wishlist") fillWithToday(appliedOnRef.current);
          setStatus(e.target.value);
        }}
      >
        {APPLICATION_STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_META[s].label}
          </option>
        ))}
      </Select>
      {/* A wishlist job has no applied date: hide the field and leave it out of the
          submission (disabled inputs aren't sent). */}
      <Field
        ref={appliedOnRef}
        label="Applied on"
        name="appliedOn"
        type="date"
        defaultValue={value("appliedOn")}
        error={err("appliedOn")}
        disabled={onWishlist}
        className={onWishlist ? "hidden" : undefined}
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
