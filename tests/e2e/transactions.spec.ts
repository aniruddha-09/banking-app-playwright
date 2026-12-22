import { readFile } from "node:fs/promises";
import { test, expect } from "../fixtures";
import { TransactionsPage } from "../pages/TransactionsPage";

test.describe("Transactions ledger", () => {
  test("searches by merchant or memo", async ({ page }) => {
    const ledger = new TransactionsPage(page);
    await ledger.goto();
    await expect(ledger.heading()).toBeVisible();
    await ledger.search("Whole");
    await expect(ledger.merchant("Whole Foods Market")).toBeVisible();
    await expect(ledger.merchant("Acme Payroll")).toHaveCount(0);
  });

  test("filters by type and category", async ({ page }) => {
    const ledger = new TransactionsPage(page);
    await ledger.goto();
    await ledger.filterByType("Credit");
    await expect(ledger.merchant("Acme Payroll")).toBeVisible();
    await expect(ledger.merchant("Whole Foods Market")).toHaveCount(0);

    await ledger.filterByType("All types");
    await ledger.filterByCategory("Groceries");
    await expect(ledger.merchant("Whole Foods Market")).toBeVisible();
    await expect(ledger.merchant("Netflix")).toHaveCount(0);
  });

  test("exports the visible ledger as CSV", async ({ page }) => {
    const ledger = new TransactionsPage(page);
    await ledger.goto();
    await ledger.search("Netflix");
    const download = await ledger.exportCsv();
    expect(download.suggestedFilename()).toBe("transactions.csv");
    const path = await download.path();
    expect(path).toBeTruthy();
    const csv = await readFile(path!, "utf8");
    expect(csv).toContain("Merchant");
    expect(csv).toContain("Netflix");
    expect(csv).not.toContain("Whole Foods Market");
  });
});
