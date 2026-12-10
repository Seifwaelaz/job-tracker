import { z } from "zod";
import { APPLICATION_STATUSES } from "@/lib/status";

/** Empty form fields arrive as "" — treat them as "not provided". */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null);

const optionalInt = z
  .union([z.literal(""), z.coerce.number().int().min(0).max(10_000_000)])
  .nullable()
  .optional()
  .transform((v) => (v === "" || v === undefined ? null : v));

export const signupSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  email: z.email("Enter a valid email").trim().toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be at most 72 characters") // bcrypt input limit
    .regex(/[a-zA-Z]/, "Password must contain a letter")
    .regex(/[0-9]/, "Password must contain a number"),
});

export const loginSchema = z.object({
  email: z.email("Enter a valid email").trim().toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const statusSchema = z.enum(APPLICATION_STATUSES);

export const applicationInputSchema = z
  .object({
    company: z.string().trim().min(1, "Company is required").max(200),
    role: z.string().trim().min(1, "Role is required").max(200),
    url: z
      .union([z.literal(""), z.url("Enter a valid URL").max(2000)])
      .nullable()
      .optional()
      .transform((v) => (v ? v : null)),
    location: optionalText(200),
    salaryMin: optionalInt,
    salaryMax: optionalInt,
    status: statusSchema.default("wishlist"),
    appliedOn: z
      .union([z.literal(""), z.iso.date("Enter a valid date")])
      .nullable()
      .optional()
      .transform((v) => (v ? v : null)),
    notes: z.string().max(10_000).optional().default(""),
  })
  .refine((v) => v.salaryMin == null || v.salaryMax == null || v.salaryMin <= v.salaryMax, {
    message: "Minimum salary cannot exceed maximum",
    path: ["salaryMax"],
  })
  .refine((v) => v.status !== "wishlist" || v.appliedOn == null, {
    message: "A wishlist job hasn't been applied to yet, so leave this date empty",
    path: ["appliedOn"],
  });

export type ApplicationInput = z.infer<typeof applicationInputSchema>;

export const listFiltersSchema = z.object({
  status: statusSchema.optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
});

export type ListFilters = z.infer<typeof listFiltersSchema>;

/** Flattens zod issues into `{ field: firstMessage }` for form display. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    out[key] ??= issue.message;
  }
  return out;
}
