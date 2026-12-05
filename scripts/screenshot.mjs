/**
 * Regenerates docs/dashboard.png with demo data.
 * Usage: npm run build && DATABASE_URL=pglite://memory npx next start -p 3300 &
 *        node scripts/screenshot.mjs
 */
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3300";
const DEMO = [
  ["Vercel", "Junior Software Engineer", "Interviewing", "Remote", "2026-11-12"],
  ["Stripe", "Software Engineer, New Grad", "Applied", "Dublin", "2026-11-20"],
  ["Shopify", "Junior Backend Developer", "Offer", "Remote", "2026-10-28"],
  ["Datadog", "Associate Software Engineer", "Rejected", "Paris", "2026-10-15"],
  ["Supabase", "Full-Stack Engineer", "Applied", "Remote", "2026-11-25"],
  ["Linear", "Product Engineer", "Wishlist", "Remote", ""],
];

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1280, height: 820 },
  deviceScaleFactor: 2,
});
const visible = (l) => l.locator("visible=true");

await page.goto(`${BASE}/signup`);
await visible(page.getByLabel("Name")).fill("Demo User");
await visible(page.getByLabel("Email")).fill(`demo-${Date.now()}@example.com`);
await visible(page.getByLabel("Password")).fill("password123");
await page.getByRole("button", { name: "Sign up" }).click();
await page.waitForURL(/dashboard/);

for (const [company, role, status, location, appliedOn] of DEMO) {
  await page.goto(`${BASE}/applications/new`);
  await visible(page.getByLabel("Company", { exact: true })).fill(company);
  await visible(page.getByLabel("Role", { exact: true })).fill(role);
  await visible(page.getByLabel("Status", { exact: true })).selectOption({ label: status });
  await visible(page.getByLabel("Location", { exact: true })).fill(location);
  if (appliedOn) await visible(page.getByLabel("Applied on")).fill(appliedOn);
  await page.getByRole("button", { name: "Add application" }).click();
  await page.waitForURL(/applications\/[0-9a-f-]{36}$/);
}

await page.goto(`${BASE}/dashboard`);
await visible(page.getByTestId("applications-list")).waitFor();
await page.screenshot({ path: "docs/dashboard.png" });
await browser.close();
console.log("Saved docs/dashboard.png");
