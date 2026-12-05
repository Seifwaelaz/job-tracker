const dateFmt = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const dateTimeFmt = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });
const moneyFmt = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

/** Formats a `YYYY-MM-DD` calendar date without shifting it across time zones. */
export function formatDate(isoDate: string): string {
  return dateFmt.format(new Date(`${isoDate}T00:00:00Z`));
}

export function formatDateTime(d: Date): string {
  return dateTimeFmt.format(d);
}

export function formatSalary(min: number | null, max: number | null): string | null {
  if (min != null && max != null) return `${moneyFmt.format(min)}–${moneyFmt.format(max)}`;
  if (min != null) return `${moneyFmt.format(min)}+`;
  if (max != null) return `up to ${moneyFmt.format(max)}`;
  return null;
}

export function formatPercent(ratio: number | null): string {
  return ratio == null ? "—" : `${Math.round(ratio * 100)}%`;
}
