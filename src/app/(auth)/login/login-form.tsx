"use client";

import { useActionState } from "react";
import { Field, FieldError } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { login, type AuthFormState } from "../actions";

/**
 * The post-login redirect target comes from `?next=`. Reading it at submit time
 * (instead of passing it from the server) keeps the login page fully static, so the
 * form never gets swapped out mid-typing by a streamed version. The server action
 * still validates it against open redirects.
 */
function loginWithNext(prev: AuthFormState, formData: FormData) {
  const next = new URLSearchParams(window.location.search).get("next");
  if (next) formData.set("next", next);
  return login(prev, formData);
}

export function LoginForm() {
  const [state, action] = useActionState<AuthFormState, FormData>(loginWithNext, {});
  return (
    <form action={action} className="space-y-4" noValidate>
      <FieldError message={state.errors?._form} />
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
        autoComplete="current-password"
        required
        error={state.errors?.password}
      />
      <SubmitButton pendingText="Logging in…" className="w-full">
        Log in
      </SubmitButton>
    </form>
  );
}
