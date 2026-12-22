import { test, expect } from "../fixtures";
import { DashboardPage } from "../pages/DashboardPage";

test.describe("Resilience", () => {
  test("shows an error banner on API 500 and recovers after retry", async ({ page }) => {
    let failAccounts = true;
    await page.route("**/api/accounts", async (route) => {
      if (failAccounts) {
        failAccounts = false;
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: "Unable to load accounts.", code: "INTERNAL_ERROR" }),
        });
        return;
      }
      await route.continue();
    });

    const dashboard = new DashboardPage(page);
    await dashboard.goto();
    await expect(dashboard.error()).toContainText("Unable to load accounts.");
    await dashboard.retry().click();
    await expect(dashboard.checkingBalance()).toHaveText("$12,480.55");
    await expect(dashboard.error()).toHaveCount(0);
  });

  test("shows a loading state on a slow network", async ({ page }) => {
    await page.route("**/api/accounts", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue();
    });

    const dashboard = new DashboardPage(page);
    await dashboard.goto();
    await expect(dashboard.loading()).toContainText("Loading accounts");
    await expect(dashboard.checkingBalance()).toHaveText("$12,480.55");
  });
});
