import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db/client";
import {
  createApplication,
  deleteApplication,
  getApplication,
  getStats,
  listApplications,
  updateApplication,
  updateStatus,
} from "@/server/repositories/applications";
import type { PublicUser } from "@/server/repositories/users";
import { toIsoDate } from "@/lib/applied-date";
import { input, makeUser, testDatabase } from "./helpers";

let db: Database;
let alice: PublicUser;
let bob: PublicUser;

beforeAll(async () => {
  db = await testDatabase();
  alice = await makeUser(db);
  bob = await makeUser(db);
});

describe("applications repository", () => {
  it("creates an application with an initial timeline event", async () => {
    const app = await createApplication(db, alice.id, input({ status: "applied" }));
    const full = await getApplication(db, alice.id, app.id);

    expect(full?.company).toBe("Acme");
    expect(full?.events).toHaveLength(1);
    expect(full?.events[0]).toMatchObject({ fromStatus: null, toStatus: "applied" });
  });

  it("records an event only when the status actually changes", async () => {
    const app = await createApplication(db, alice.id, input());
    await updateStatus(db, alice.id, app.id, "applied");
    await updateApplication(db, alice.id, app.id, { notes: "Referred by a friend" });
    await updateStatus(db, alice.id, app.id, "applied"); // no-op transition
    await updateStatus(db, alice.id, app.id, "interviewing");

    const full = await getApplication(db, alice.id, app.id);
    expect(full?.notes).toBe("Referred by a friend");
    expect(full?.events.map((e) => [e.fromStatus, e.toStatus])).toEqual([
      [null, "wishlist"],
      ["wishlist", "applied"],
      ["applied", "interviewing"],
    ]);
  });

  it("isolates users from each other's data", async () => {
    const app = await createApplication(db, alice.id, input({ company: "Secret Corp" }));

    expect(await getApplication(db, bob.id, app.id)).toBeNull();
    expect(await updateStatus(db, bob.id, app.id, "offer")).toBeNull();
    expect(await deleteApplication(db, bob.id, app.id)).toBe(false);
    expect((await listApplications(db, bob.id)).map((a) => a.company)).not.toContain("Secret Corp");
    // Untouched for the owner.
    expect((await getApplication(db, alice.id, app.id))?.status).toBe("wishlist");
  });

  it("filters by status and searches company/role case-insensitively", async () => {
    const user = await makeUser(db);
    await createApplication(db, user.id, input({ company: "Globex", role: "Frontend Dev" }));
    await createApplication(db, user.id, input({ company: "Initech", status: "applied" }));
    await createApplication(db, user.id, input({ company: "100% Remote Co" }));

    expect((await listApplications(db, user.id, { status: "applied" })).length).toBe(1);
    expect((await listApplications(db, user.id, { q: "frontend" }))[0].company).toBe("Globex");
    // LIKE wildcards in user input are treated literally.
    expect((await listApplications(db, user.id, { q: "%" })).map((a) => a.company)).toEqual([
      "100% Remote Co",
    ]);
  });

  it("orders by most recently updated", async () => {
    const user = await makeUser(db);
    const first = await createApplication(db, user.id, input({ company: "First" }));
    await createApplication(db, user.id, input({ company: "Second" }));
    await updateStatus(db, user.id, first.id, "applied");

    expect((await listApplications(db, user.id)).map((a) => a.company)).toEqual([
      "First",
      "Second",
    ]);
  });

  it("keeps the applied date consistent with the status", async () => {
    const today = toIsoDate(new Date());

    const wish = await createApplication(db, alice.id, input());
    expect(wish.appliedOn).toBeNull();
    expect((await createApplication(db, alice.id, input({ status: "applied" }))).appliedOn).toBe(
      today,
    );
    const dated = await createApplication(
      db,
      alice.id,
      input({ status: "applied", appliedOn: "2026-11-20" }),
    );
    expect(dated.appliedOn).toBe("2026-11-20");

    // Leaving the wishlist dates it today; going back clears the date.
    expect((await updateStatus(db, alice.id, wish.id, "applied"))?.appliedOn).toBe(today);
    expect((await updateStatus(db, alice.id, wish.id, "wishlist"))?.appliedOn).toBeNull();

    // Any other change keeps the date that's there.
    expect((await updateStatus(db, alice.id, dated.id, "interviewing"))?.appliedOn).toBe(
      "2026-11-20",
    );
    expect((await updateApplication(db, alice.id, dated.id, { notes: "Call" }))?.appliedOn).toBe(
      "2026-11-20",
    );
  });

  it("treats malformed ids as not found instead of throwing", async () => {
    expect(await getApplication(db, alice.id, "not-a-uuid")).toBeNull();
    expect(await updateStatus(db, alice.id, "123", "offer")).toBeNull();
    expect(await deleteApplication(db, alice.id, "'; drop table users;--")).toBe(false);
  });

  it("deletes an application and cascades its events", async () => {
    const app = await createApplication(db, alice.id, input());
    expect(await deleteApplication(db, alice.id, app.id)).toBe(true);
    expect(await getApplication(db, alice.id, app.id)).toBeNull();
  });
});

describe("getStats", () => {
  it("returns zeroes and a null response rate for a new user", async () => {
    const user = await makeUser(db);
    const stats = await getStats(db, user.id);
    expect(stats.total).toBe(0);
    expect(stats.byStatus.applied).toBe(0);
    expect(stats.responseRate).toBeNull();
  });

  it("counts by status and computes response rate from history", async () => {
    const user = await makeUser(db);
    await createApplication(db, user.id, input()); // wishlist: excluded from rate
    await createApplication(db, user.id, input({ status: "applied" }));
    await createApplication(db, user.id, input({ status: "applied" }));
    const interviewed = await createApplication(db, user.id, input({ status: "applied" }));
    await updateStatus(db, user.id, interviewed.id, "interviewing");
    await updateStatus(db, user.id, interviewed.id, "rejected"); // still a response

    const stats = await getStats(db, user.id);
    expect(stats.total).toBe(4);
    expect(stats.byStatus).toMatchObject({ wishlist: 1, applied: 2, rejected: 1 });
    expect(stats.responseRate).toBeCloseTo(1 / 3);
  });

  it("does not count a rejection without an interview as a response", async () => {
    const user = await makeUser(db);
    const rejected = await createApplication(db, user.id, input({ status: "applied" }));
    await updateStatus(db, user.id, rejected.id, "rejected"); // no interview, so not a response

    const stats = await getStats(db, user.id);
    expect(stats.total).toBe(1);
    expect(stats.byStatus).toMatchObject({ rejected: 1 });
    expect(stats.responseRate).toBe(0);
  });
});
