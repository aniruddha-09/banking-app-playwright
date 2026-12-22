import { test, expect } from "../fixtures";
import { DashboardPage } from "../pages/DashboardPage";
import { TransactionsPage } from "../pages/TransactionsPage";
import { TransfersPage } from "../pages/TransfersPage";

test.describe("Transfers", () => {
  test("moves money between accounts and updates the ledger", async ({ page }) => {
    const transfers = new TransfersPage(page);
    await transfers.goto();
    await expect(transfers.heading()).toBeVisible();
    await expect(transfers.checkingBalance()).toHaveText("$12,480.55");
    await expect(transfers.savingsBalance()).toHaveText("$48,250.00");

    await transfers.transferToSavings("100.00", "Rent buffer");
    await expect(transfers.success()).toContainText("Transferred $100.00");
    await expect(transfers.checkingBalance()).toHaveText("$12,380.55");
    await expect(transfers.savingsBalance()).toHaveText("$48,350.00");

    const dashboard = new DashboardPage(page);
    await dashboard.goto();
    await expect(dashboard.checkingBalance()).toHaveText("$12,380.55");
    await expect(dashboard.savingsBalance()).toHaveText("$48,350.00");

    const ledger = new TransactionsPage(page);
    await ledger.goto();
    await expect(ledger.merchant("Transfer to High-Yield Savings")).toBeVisible();
    await expect(ledger.merchant("Transfer from Everyday Checking")).toBeVisible();
  });

  test("rejects transfers that exceed the available balance", async ({ page }) => {
    const transfers = new TransfersPage(page);
    await transfers.goto();
    await transfers.transferToSavings("20000.00");
    await expect(transfers.error()).toHaveText("Insufficient funds");
    await expect(transfers.checkingBalance()).toHaveText("$12,480.55");
  });

  test("validates invalid transfer amounts", async ({ page }) => {
    const transfers = new TransfersPage(page);
    await transfers.goto();
    await transfers.fillAmount("0");
    await transfers.submit();
    await expect(transfers.error()).toContainText("Enter an amount greater than $0.00");
    await expect(transfers.checkingBalance()).toHaveText("$12,480.55");
  });

  test("prevents a double submit from posting two transfers", async ({ page }) => {
    await page.route("**/api/transfers", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      await route.continue();
    });

    const transfers = new TransfersPage(page);
    await transfers.goto();
    await page.getByLabel("From account").selectOption("acc_checking");
    await page.getByLabel("To account").selectOption("acc_savings");
    await page.getByLabel("Amount").fill("25.00");
    await page.getByLabel("Memo").fill("Idempotent submit");

    const submit = page.getByRole("button", { name: /Transfer/ });
    await submit.click();
    await submit.click({ force: true });

    await expect(transfers.success()).toContainText("Transferred $25.00");
    await expect(transfers.checkingBalance()).toHaveText("$12,455.55");
    await expect(transfers.savingsBalance()).toHaveText("$48,275.00");
  });
});
