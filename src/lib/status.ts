/**
 * Status constants live here, not in the DB schema, so client components can
 * import them without pulling the ORM into the browser bundle.
 */
export const APPLICATION_STATUSES = [
  "wishlist",
  "applied",
  "interviewing",
  "offer",
  "rejected",
  "withdrawn",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const STATUS_META: Record<ApplicationStatus, { label: string; className: string }> = {
  wishlist: { label: "Wishlist", className: "bg-slate-100 text-slate-700 ring-slate-200" },
  applied: { label: "Applied", className: "bg-blue-50 text-blue-700 ring-blue-200" },
  interviewing: { label: "Interviewing", className: "bg-amber-50 text-amber-800 ring-amber-200" },
  offer: { label: "Offer", className: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  rejected: { label: "Rejected", className: "bg-rose-50 text-rose-700 ring-rose-200" },
  withdrawn: { label: "Withdrawn", className: "bg-zinc-100 text-zinc-500 ring-zinc-200" },
};
