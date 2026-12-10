import { expect, test, type Locator, type Page } from "@playwright/test";
import { toIsoDate } from "../../src/lib/applied-date";
import { formatDate } from "../../src/lib/format";

/**
 * Next.js 16 keeps recently visited pages mounted but hidden (React <Activity>) so
 * back/forward navigation is instant. Role queries already ignore hidden elements;
 * label/text/test-id queries don't, so they go through `visible()`.
 */
const visible = (l: Locator) => l.locator("visible=true");
const field = (page: Page, label: string) => visible(page.getByLabel(label, { exact: true }));
const text = (page: Page, t: string | RegExp) => visible(page.getByText(t));
const testId = (page: Page, id: string) => visible(page.getByTestId(id));

const uniqueEmail = () => `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;

async function signUp(page: Page, name = "Test User") {
  const email = uniqueEmail();
  await page.goto("/signup");
  await field(page, "Name").fill(name);
  await field(page, "Email").fill(email);
  await field(page, "Password").fill("password123");
  await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  return { email, password: "password123" };
}

async function addApplication(page: Page, company: string, role: string, status?: string) {
  await page.getByRole("link", { name: "+ New application" }).click();
  await expect(page).toHaveURL(/\/applications\/new$/);
  await field(page, "Company").fill(company);
  await field(page, "Role").fill(role);
  if (status) await field(page, "Status").selectOption({ label: status });
  await page.getByRole("button", { name: "Add application" }).click();
  await expect(page.getByRole("heading", { name: role })).toBeVisible();
}

async function changeStatus(page: Page, status: string) {
  await field(page, "Status").selectOption(status);
  await page.getByRole("button", { name: "Update status" }).click();
}

test("redirects anonymous users to login and back after signing in", async ({ page }) => {
  const { email, password } = await signUp(page);
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto("/applications/new");
  await expect(page).toHaveURL(/\/login\?next=%2Fapplications%2Fnew$/);

  await field(page, "Email").fill(email);
  await field(page, "Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/applications\/new$/);
});

test("shows validation errors without losing input", async ({ page }) => {
  await signUp(page);
  await page.goto("/applications/new");
  await field(page, "Company").fill("Acme");
  await field(page, "Salary min").fill("90000");
  await field(page, "Salary max").fill("50000");
  await page.getByRole("button", { name: "Add application" }).click();

  await expect(text(page, "Role is required")).toBeVisible();
  await expect(text(page, "Minimum salary cannot exceed maximum")).toBeVisible();
  await expect(field(page, "Company")).toHaveValue("Acme");
});

test("rejects a wrong password with a generic message", async ({ page }) => {
  const { email } = await signUp(page);
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await field(page, "Email").fill(email);
  await field(page, "Password").fill("wrong-password1");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(text(page, "Invalid email or password")).toBeVisible();
});

test("tracks an application through its lifecycle", async ({ page }) => {
  await signUp(page, "Lifecycle Tester");
  await expect(testId(page, "current-user")).toHaveText("Lifecycle Tester");
  await expect(text(page, "No applications yet.")).toBeVisible();

  await addApplication(page, "Globex", "Junior Backend Engineer", "Applied");

  // Move it forward and check the timeline records each step.
  await changeStatus(page, "interviewing");
  await expect(testId(page, "timeline")).toContainText("Applied → Interviewing");
  await changeStatus(page, "offer");
  await expect(testId(page, "timeline")).toContainText("Interviewing → Offer");

  await page.getByRole("link", { name: "← All applications" }).click();
  await expect(testId(page, "stat-total")).toHaveText("1");
  await expect(testId(page, "stat-offers")).toHaveText("1");
  await expect(text(page, "100%")).toBeVisible(); // response rate

  // Edit.
  await page.getByRole("link", { name: "Globex" }).click();
  await page.getByRole("link", { name: "Edit" }).click();
  await field(page, "Notes").fill("Offer call on Friday");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(text(page, "Offer call on Friday")).toBeVisible();

  // Search and filter.
  await page.getByRole("link", { name: "← All applications" }).click();
  await addApplication(page, "Initech", "Frontend Developer");
  await page.getByRole("link", { name: "← All applications" }).click();

  await page.getByRole("searchbox", { name: "Search applications" }).fill("initech");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/q=initech/);
  const rows = testId(page, "applications-list").getByRole("row");
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("Initech");

  await page.goto("/dashboard?status=offer");
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("Globex");

  // Delete.
  await rows.first().getByRole("link", { name: "Globex" }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(testId(page, "stat-total")).toHaveText("1");
});

test("keeps the applied date in step with the status", async ({ page }) => {
  // The app server runs on this machine, so "today" is the same for both.
  const today = toIsoDate(new Date());
  await signUp(page);
  await page.goto("/applications/new");

  // New jobs start as Applied, dated today.
  await expect(field(page, "Status")).toHaveValue("applied");
  await expect(field(page, "Applied on")).toHaveValue(today);

  // A wishlist job has no applied date, so the field goes away.
  await field(page, "Status").selectOption("wishlist");
  await expect(field(page, "Applied on")).toHaveCount(0);
  await field(page, "Company").fill("Umbrella");
  await field(page, "Role").fill("QA Engineer");
  await page.getByRole("button", { name: "Add application" }).click();
  await expect(page.getByRole("heading", { name: "QA Engineer" })).toBeVisible();
  await expect(text(page, "Not applied yet")).toBeVisible();

  // Moving it off the wishlist dates it today.
  await changeStatus(page, "applied");
  await expect(testId(page, "timeline")).toContainText("Wishlist → Applied");
  await expect(text(page, new RegExp(`^${formatDate(today)}$`))).toBeVisible();
});

test("users cannot see each other's applications", async ({ browser }) => {
  const alice = await (await browser.newContext()).newPage();
  await signUp(alice, "Alice");
  await addApplication(alice, "Alice Corp", "Secret Role");
  const privateUrl = alice.url();

  const bob = await (await browser.newContext()).newPage();
  await signUp(bob, "Bob");
  await bob.goto(privateUrl);
  await expect(bob.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await bob.goto("/dashboard");
  await expect(text(bob, "Alice Corp")).toHaveCount(0);
});

test("health endpoint reports database connectivity", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.ok()).toBe(true);
  expect(await res.json()).toMatchObject({ status: "ok", db: "ok" });
});
