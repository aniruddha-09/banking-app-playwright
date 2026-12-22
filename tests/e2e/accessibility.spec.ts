import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "../fixtures";

const AUTHENTICATED_VIEWS = [
  { path: "/dashboard", heading: "Overview" },
  { path: "/transfers", heading: "Transfers" },
  { path: "/transactions", heading: "Ledger & Audit" },
  { path: "/risk", heading: "Risk Queue" },
  { path: "/cards", heading: "Cards" },
] as const;

async function expectNoSeriousViolations(page: import("@playwright/test").Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "critical" || violation.impact === "serious",
  );
  expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
}

test.describe("Accessibility", () => {
  test("login view has no serious WCAG 2.1 AA violations", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expectNoSeriousViolations(page);
  });

  for (const view of AUTHENTICATED_VIEWS) {
    test(`${view.heading} has no serious WCAG 2.1 AA violations`, async ({ page }) => {
      await page.goto(view.path);
      await expect(page.getByRole("heading", { name: view.heading })).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
});
