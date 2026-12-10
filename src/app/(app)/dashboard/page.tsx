import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { getStats, listApplications } from "@/server/repositories/applications";
import { listFiltersSchema } from "@/lib/validation";
import { APPLICATION_STATUSES, STATUS_META } from "@/lib/status";
import { formatDate, formatPercent } from "@/lib/format";
import { Card, StatusBadge, buttonStyles } from "@/components/ui";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const user = await requireUser();
  const filters = listFiltersSchema.parse(await searchParams);
  const db = await getDb();
  // Independent queries: run them concurrently.
  const [stats, apps] = await Promise.all([
    getStats(db, user.id),
    listApplications(db, user.id, filters),
  ]);
  const isFiltered = Boolean(filters.status || filters.q);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-slate-900">Your applications</h1>
        <Link href="/applications/new" className={buttonStyles.primary}>
          + New application
        </Link>
      </div>

      <section aria-label="Statistics" className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Total" value={stats.total} testId="stat-total" />
        <Stat
          label="Active"
          value={stats.byStatus.applied + stats.byStatus.interviewing}
          hint="Applied + interviewing"
        />
        <Stat label="Offers" value={stats.byStatus.offer} testId="stat-offers" />
        <Stat
          label="Response rate"
          value={formatPercent(stats.responseRate)}
          hint="Reached interview or offer"
        />
      </section>

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        <FilterPill href={filterHref({ q: filters.q })} active={!filters.status}>
          All <span className="text-slate-400">{stats.total}</span>
        </FilterPill>
        {APPLICATION_STATUSES.map((s) => (
          <FilterPill
            key={s}
            href={filterHref({ status: s, q: filters.q })}
            active={filters.status === s}
          >
            {STATUS_META[s].label} <span className="text-slate-400">{stats.byStatus[s]}</span>
          </FilterPill>
        ))}
      </nav>

      <form className="flex gap-2" role="search">
        {filters.status && <input type="hidden" name="status" value={filters.status} />}
        <input
          type="search"
          name="q"
          defaultValue={filters.q}
          placeholder="Search company or role…"
          aria-label="Search applications"
          className="w-full max-w-sm rounded-md border-0 bg-white px-3 py-2 text-sm shadow-sm ring-1 ring-slate-300 ring-inset focus:ring-2 focus:ring-indigo-600"
        />
        <button type="submit" className={buttonStyles.secondary}>
          Search
        </button>
      </form>

      {apps.length === 0 ? (
        <Card className="text-center">
          <p className="text-slate-600">
            {isFiltered ? "No applications match these filters." : "No applications yet."}
          </p>
          {!isFiltered && (
            <Link href="/applications/new" className={`${buttonStyles.primary} mt-4`}>
              Add your first application
            </Link>
          )}
        </Card>
      ) : (
        <Card padded={false} className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th scope="col" className="px-6 py-3 font-medium">
                  Company
                </th>
                <th scope="col" className="px-6 py-3 font-medium">
                  Role
                </th>
                <th scope="col" className="px-6 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="hidden px-6 py-3 font-medium sm:table-cell">
                  Applied
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100" data-testid="applications-list">
              {apps.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50">
                  <td className="px-6 py-3 font-medium text-slate-900">
                    <Link href={`/applications/${a.id}`} className="hover:underline">
                      {a.company}
                    </Link>
                  </td>
                  <td className="px-6 py-3 text-slate-700">{a.role}</td>
                  <td className="px-6 py-3">
                    <StatusBadge status={a.status} />
                  </td>
                  <td className="hidden px-6 py-3 text-slate-500 sm:table-cell">
                    {a.status !== "wishlist" && a.appliedOn ? formatDate(a.appliedOn) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

function filterHref(params: { status?: string; q?: string }) {
  const sp = new URLSearchParams();
  if (params.status) sp.set("status", params.status);
  if (params.q) sp.set("q", params.q);
  const qs = sp.toString();
  return qs ? `/dashboard?${qs}` : "/dashboard";
}

function Stat({
  label,
  value,
  hint,
  testId,
}: {
  label: string;
  value: number | string;
  hint?: string;
  testId?: string;
}) {
  return (
    <Card padded={false} className="p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900" data-testid={testId}>
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </Card>
  );
}

function FilterPill({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`rounded-full px-3 py-1 text-sm ring-1 ring-inset ${
        active
          ? "bg-indigo-600 text-white ring-indigo-600"
          : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50"
      }`}
    >
      {children}
    </Link>
  );
}
