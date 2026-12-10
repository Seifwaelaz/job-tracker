import { and, asc, count, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import type { Database } from "@/server/db/client";
import {
  APPLICATION_STATUSES,
  applicationEvents,
  applications,
  type Application,
  type ApplicationEvent,
  type ApplicationStatus,
} from "@/server/db/schema";
import type { ApplicationInput, ListFilters } from "@/lib/validation";
import { resolveAppliedOn, toIsoDate } from "@/lib/applied-date";

/**
 * Every query is scoped by `userId`. Callers pass the id of the authenticated user,
 * so one user can never read or modify another user's rows, even with a guessed id.
 */

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** Ids come from URLs; a malformed one is "not found", not a Postgres cast error. */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (id: string) => UUID_RE.test(id);

export async function listApplications(
  db: Database,
  userId: string,
  filters: ListFilters = {},
): Promise<Application[]> {
  const conditions: SQL[] = [eq(applications.userId, userId)];
  if (filters.status) conditions.push(eq(applications.status, filters.status));
  if (filters.q) {
    const pattern = `%${escapeLike(filters.q)}%`;
    conditions.push(or(ilike(applications.company, pattern), ilike(applications.role, pattern))!);
  }
  return db
    .select()
    .from(applications)
    .where(and(...conditions))
    .orderBy(desc(applications.updatedAt));
}

export async function getApplication(
  db: Database,
  userId: string,
  id: string,
): Promise<(Application & { events: ApplicationEvent[] }) | null> {
  if (!isUuid(id)) return null;
  const row = await db.query.applications.findFirst({
    where: and(eq(applications.id, id), eq(applications.userId, userId)),
    with: { events: { orderBy: [asc(applicationEvents.createdAt)] } },
  });
  return row ?? null;
}

export async function createApplication(
  db: Database,
  userId: string,
  input: ApplicationInput,
): Promise<Application> {
  const appliedOn = resolveAppliedOn({
    from: null,
    to: input.status,
    date: input.appliedOn,
    today: toIsoDate(new Date()),
  });
  // The row and its first timeline event are written atomically.
  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(applications)
      .values({ ...input, appliedOn, userId })
      .returning();
    await tx
      .insert(applicationEvents)
      .values({ applicationId: created.id, fromStatus: null, toStatus: created.status });
    return created;
  });
}

export async function updateApplication(
  db: Database,
  userId: string,
  id: string,
  input: Partial<ApplicationInput>,
): Promise<Application | null> {
  if (!isUuid(id)) return null;
  return db.transaction(async (tx) => {
    // Lock the row so concurrent status changes can't record a stale `fromStatus`.
    const [current] = await tx
      .select({ status: applications.status, appliedOn: applications.appliedOn })
      .from(applications)
      .where(and(eq(applications.id, id), eq(applications.userId, userId)))
      .for("update");
    if (!current) return null;

    // A status-only change (the "Update status" button) sends no date, so the
    // stored one is the starting point.
    const appliedOn = resolveAppliedOn({
      from: current.status,
      to: input.status ?? current.status,
      date: input.appliedOn !== undefined ? input.appliedOn : current.appliedOn,
      today: toIsoDate(new Date()),
    });

    const [updated] = await tx
      .update(applications)
      .set({ ...input, appliedOn, updatedAt: new Date() })
      .where(and(eq(applications.id, id), eq(applications.userId, userId)))
      .returning();

    if (input.status && input.status !== current.status) {
      await tx
        .insert(applicationEvents)
        .values({ applicationId: id, fromStatus: current.status, toStatus: input.status });
    }
    return updated;
  });
}

export function updateStatus(
  db: Database,
  userId: string,
  id: string,
  status: ApplicationStatus,
): Promise<Application | null> {
  return updateApplication(db, userId, id, { status });
}

export async function deleteApplication(
  db: Database,
  userId: string,
  id: string,
): Promise<boolean> {
  if (!isUuid(id)) return false;
  const deleted = await db
    .delete(applications)
    .where(and(eq(applications.id, id), eq(applications.userId, userId)))
    .returning({ id: applications.id });
  return deleted.length > 0;
}

export type DashboardStats = {
  total: number;
  byStatus: Record<ApplicationStatus, number>;
  /** Submitted applications that progressed to an interview or offer (0–1). */
  responseRate: number | null;
};

export async function getStats(db: Database, userId: string): Promise<DashboardStats> {
  // One GROUP BY query instead of one count per status.
  const rows = await db
    .select({ status: applications.status, n: count() })
    .from(applications)
    .where(eq(applications.userId, userId))
    .groupBy(applications.status);

  const byStatus = Object.fromEntries(APPLICATION_STATUSES.map((s) => [s, 0])) as Record<
    ApplicationStatus,
    number
  >;
  for (const r of rows) byStatus[r.status] = Number(r.n);

  // "Responded" uses the event history, so an application rejected *after* an
  // interview still counts as a response. Columns inside the correlated subquery are
  // qualified explicitly: Drizzle renders select-list columns unqualified, which would
  // make `application_id = id` resolve both sides to the events table.
  const [funnel] = await db
    .select({
      submitted: sql<number>`count(*) filter (where ${applications}.status <> 'wishlist')`,
      responded: sql<number>`count(*) filter (where ${applications}.status <> 'wishlist' and exists (
        select 1 from ${applicationEvents} e
        where e.application_id = ${applications}.id
          and e.to_status in ('interviewing', 'offer')
      ))`,
    })
    .from(applications)
    .where(eq(applications.userId, userId));

  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
  const submitted = Number(funnel.submitted);
  const responded = Number(funnel.responded);
  return {
    total,
    byStatus,
    responseRate: submitted > 0 ? responded / submitted : null,
  };
}
