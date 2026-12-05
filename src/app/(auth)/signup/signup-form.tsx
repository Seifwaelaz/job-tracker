"use client";

import { useActionState } from "react";
import { Field, FieldError } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { signup, type AuthFormState } from "../actions";

export function SignupForm() {
  const [state, action] = useActionState<AuthFormState, FormData>(signup, {});
  return (
    <form action={action} className="space-y-4" noValidate>
      <FieldError message={state.errors?._form} />
      <Field
        label="Name"
        name="name"
        autoComplete="name"
        required
        defaultValue={state.values?.name}
        error={state.errors?.name}
      />
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        error={state.errors?.email}
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        hint="At least 8 characters, with a letter and a number."
        error={state.errors?.password}
      />
      <SubmitButton pendingText="Creating account…" className="w-full">
        Sign up
      </SubmitButton>
    </form>
  );
}
