import { test, expect } from "../fixtures";
import { TransfersPage } from "../pages/TransfersPage";

test.describe("Chaos simulator", () => {
  test("recovers from a forced transfer 500 and can replay an idempotent retry", async ({ page }) => {
    const transfers = new TransfersPage(page);
    await transfers.goto();

    await page.getByRole("button", { name: /Chaos Simulator/ }).click();
    await expect(page.getByRole("dialog", { name: "Chaos Simulator" })).toBeVisible();
    await page.getByRole("button", { name: "Force next transfer error (500)" }).click();
    await page.getByRole("button", { name: "Close" }).click();

    await transfers.transferToSavings("15.00", "Chaos retry");
    await expect(transfers.error()).toContainText("Chaos simulator forced a 500 response.");
    await transfers.transferToSavings("15.00", "Chaos retry");
    await expect(transfers.success()).toContainText("Transferred $15.00");

    await page.getByLabel("Amount").fill("12.00");
    await page.getByRole("button", { name: "Test Idempotent Retry" }).click();
    await expect(page.getByText("Idempotent-Replayed: true")).toBeVisible();
    await expect(transfers.checkingBalance()).toHaveText("$12,453.55");
  });
});
