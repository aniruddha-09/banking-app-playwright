import { test, expect } from "../fixtures";
import { DashboardPage } from "../pages/DashboardPage";
import { RiskQueuePage } from "../pages/RiskQueuePage";
import { TransfersPage } from "../pages/TransfersPage";

test.describe("Risk queue", () => {
  test("holds a high-value transfer and settles it after approval", async ({ page }) => {
    const transfers = new TransfersPage(page);
    await transfers.goto();
    await transfers.transferToSavings("2500.00", "Board reserve");
    await expect(transfers.success()).toContainText("pending review");
    await expect(transfers.checkingBalance()).toHaveText("$12,480.55");

    const risk = new RiskQueuePage(page);
    await risk.goto();
    await expect(risk.heading()).toBeVisible();
    await expect(risk.pendingItem("High-value transfer")).toBeVisible();
    await risk.approve("High-value transfer");
    await expect(page.getByText("No transfers are waiting for review.")).toBeVisible();

    const dashboard = new DashboardPage(page);
    await dashboard.goto();
    await expect(dashboard.checkingBalance()).toHaveText("$9,980.55");
    await expect(dashboard.savingsBalance()).toHaveText("$50,750.00");
  });

  test("rejects a flagged transfer from the risk queue", async ({ page }) => {
    const transfers = new TransfersPage(page);
    await transfers.goto();
    await transfers.transferToSavings("2600.00", "Reject reserve");
    await expect(transfers.success()).toContainText("pending review");

    const risk = new RiskQueuePage(page);
    await risk.goto();
    await risk.reject("High-value transfer");
    await expect(page.getByText("No transfers are waiting for review.")).toBeVisible();

    await transfers.goto();
    await expect(transfers.checkingBalance()).toHaveText("$12,480.55");
  });

  test("flags a velocity burst after four outbound recipient transfers", async ({ page }) => {
    const transfers = new TransfersPage(page);
    await transfers.goto();
    await page.getByLabel("Someone else").check();
    await page.getByLabel("Recipient name").fill("Northwind Traders");

    for (let index = 0; index < 3; index += 1) {
      await page.getByLabel("Amount").fill("10.00");
      await page.getByRole("button", { name: "Transfer money" }).click();
      await expect(transfers.success()).toContainText("Transferred $10.00");
    }

    await page.getByLabel("Amount").fill("10.00");
    await page.getByRole("button", { name: "Transfer money" }).click();
    await expect(transfers.success()).toContainText("pending review");

    const risk = new RiskQueuePage(page);
    await risk.goto();
    await expect(risk.pendingItem("Velocity burst")).toBeVisible();
  });

  test("blocks a sanctioned recipient in the transfer form", async ({ page }) => {
    const transfers = new TransfersPage(page);
    await transfers.goto();
    await page.getByLabel("Someone else").check();
    await page.getByLabel("Recipient name").fill("blocked@example.com");
    await page.getByLabel("Amount").fill("40.00");
    await page.getByRole("button", { name: "Transfer money" }).click();
    await expect(transfers.error()).toContainText("Transfer blocked by risk controls.");
    await expect(transfers.checkingBalance()).toHaveText("$12,480.55");
  });
});
