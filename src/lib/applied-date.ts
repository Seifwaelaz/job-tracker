import type { ApplicationStatus } from "@/lib/status";

/** `YYYY-MM-DD` for the given moment, in the local time zone of whoever runs it. */
export function toIsoDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Keeps the "applied on" date consistent with the status:
 * - a wishlist job hasn't been applied to yet, so it has no date;
 * - a job created past the wishlist, or moved off it, gets today's date if it has none;
 * - any other job keeps the date it has (an old job may legitimately have none).
 *
 * `from` is the previous status, or `null` for a new job.
 */
export function resolveAppliedOn({
  from,
  to,
  date,
  today,
}: {
  from: ApplicationStatus | null;
  to: ApplicationStatus;
  date: string | null;
  today: string;
}): string | null {
  if (to === "wishlist") return null;
  if (date) return date;
  return from === null || from === "wishlist" ? today : null;
}
