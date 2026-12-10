import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { getApplication } from "@/server/repositories/applications";
import { APPLICATION_STATUSES, STATUS_META } from "@/lib/status";
import { formatDate, formatDateTime, formatSalary } from "@/lib/format";
import { Card, StatusBadge, buttonStyles } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { deleteApplicationAction, updateStatusAction } from "../actions";

export async function generateMetadata({
  params,
}: PageProps<"/applications/[id]">): Promise<Metadata> {
  const { id } = await params;
  const user = await requireUser();
  const app = await getApplication(await getDb(), user.id, id);
  return { title: app ? `${app.role} at ${app.company}` : "Not found" };
}

export default async function ApplicationPage({ params }: PageProps<"/applications/[id]">) {
  const { id } = await params;
  const user = await requireUser();
  const app = await getApplication(await getDb(), user.id, id);
  if (!app) notFound();

  const salary = formatSalary(app.salaryMin, app.salaryMax);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/dashboard" className="text-sm text-slate-500 hover:text-slate-700">
          ← All applications
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">{app.role}</h1>
            <p className="text-slate-600">{app.company}</p>
          </div>
          <div className="flex gap-3">
            <Link href={`/applications/${app.id}/edit`} className={buttonStyles.secondary}>
              Edit
            </Link>
            <form action={deleteApplicationAction.bind(null, app.id)}>
              <SubmitButton variant="danger" pendingText="Deleting…">
                Delete
              </SubmitButton>
            </form>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="space-y-5 lg:col-span-2">
          <form
            action={updateStatusAction.bind(null, app.id)}
            className="flex flex-wrap items-end gap-3"
          >
            <div>
              <label htmlFor="status" className="mb-1 block text-sm font-medium text-slate-700">
                Status
              </label>
              <select
                id="status"
                name="status"
                defaultValue={app.status}
                key={app.status /* reset after a successful change */}
                className="rounded-md border-0 bg-white px-3 py-2 text-sm shadow-sm ring-1 ring-slate-300 ring-inset focus:ring-2 focus:ring-indigo-600"
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_META[s].label}
                  </option>
                ))}
              </select>
            </div>
            <SubmitButton variant="secondary" pendingText="Updating…">
              Update status
            </SubmitButton>
          </form>

          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <Detail label="Current status">
              <StatusBadge status={app.status} />
            </Detail>
            <Detail label="Applied on">
              {app.status === "wishlist"
                ? "Not applied yet"
                : app.appliedOn
                  ? formatDate(app.appliedOn)
                  : "—"}
            </Detail>
            <Detail label="Location">{app.location ?? "—"}</Detail>
            <Detail label="Salary">{salary ?? "—"}</Detail>
            <Detail label="Job posting" className="sm:col-span-2">
              {app.url ? (
                <a
                  href={app.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all text-indigo-600 hover:text-indigo-500"
                >
                  {app.url}
                </a>
              ) : (
                "—"
              )}
            </Detail>
          </dl>

          <div>
            <h2 className="mb-2 text-sm font-medium text-slate-500">Notes</h2>
            <p className="text-sm whitespace-pre-wrap text-slate-800">
              {app.notes || <span className="text-slate-400">No notes yet.</span>}
            </p>
          </div>
        </Card>

        <Card>
          <h2 className="mb-4 text-sm font-medium text-slate-500">Timeline</h2>
          <ol className="space-y-4" data-testid="timeline">
            {[...app.events].reverse().map((e) => (
              <li key={e.id} className="flex gap-3 text-sm">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500" />
                <div>
                  <p className="text-slate-800">
                    {e.fromStatus ? (
                      <>
                        {STATUS_META[e.fromStatus].label} → {STATUS_META[e.toStatus].label}
                      </>
                    ) : (
                      <>Added as {STATUS_META[e.toStatus].label}</>
                    )}
                  </p>
                  <time className="text-xs text-slate-500" dateTime={e.createdAt.toISOString()}>
                    {formatDateTime(e.createdAt)}
                  </time>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}

function Detail({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt className="text-slate-500">{label}</dt>
      <dd className="mt-1 text-slate-900">{children}</dd>
    </div>
  );
}
