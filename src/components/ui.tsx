import type { ComponentProps, ReactNode } from "react";
import { STATUS_META, type ApplicationStatus } from "@/lib/status";

export const buttonStyles = {
  primary:
    "inline-flex items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-60",
  secondary:
    "inline-flex items-center justify-center rounded-md bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-300 ring-inset hover:bg-slate-50 disabled:opacity-60",
  danger:
    "inline-flex items-center justify-center rounded-md bg-white px-4 py-2 text-sm font-medium text-rose-600 shadow-sm ring-1 ring-rose-200 ring-inset hover:bg-rose-50 disabled:opacity-60",
};

const inputClass =
  "block w-full rounded-md border-0 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm ring-1 ring-slate-300 ring-inset placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-600 focus:ring-inset aria-invalid:ring-rose-400";

type FieldProps = {
  label: string;
  name: string;
  error?: string;
  hint?: ReactNode;
  className?: string;
};

export function Field({
  label,
  name,
  error,
  hint,
  className,
  ...props
}: FieldProps & Omit<ComponentProps<"input">, "name">) {
  const id = `field-${name}`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <input
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={inputClass}
        {...props}
      />
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

export function TextArea({
  label,
  name,
  error,
  className,
  ...props
}: FieldProps & Omit<ComponentProps<"textarea">, "name">) {
  const id = `field-${name}`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <textarea
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        className={inputClass}
        {...props}
      />
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

export function Select({
  label,
  name,
  error,
  className,
  children,
  ...props
}: FieldProps & Omit<ComponentProps<"select">, "name">) {
  const id = `field-${name}`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <select id={id} name={name} className={inputClass} {...props}>
        {children}
      </select>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

export function FieldError({ id, message }: { id?: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-xs text-rose-600">
      {message}
    </p>
  );
}

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}

export function Card({
  children,
  className = "",
  padded = true,
}: {
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <div
      className={`rounded-xl bg-white shadow-sm ring-1 ring-slate-200 ${padded ? "p-6" : ""} ${className}`}
    >
      {children}
    </div>
  );
}
