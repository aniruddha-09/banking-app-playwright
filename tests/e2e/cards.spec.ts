import { test, expect } from "../fixtures";
import { CardsPage } from "../pages/CardsPage";

test.describe("Cards", () => {
  test("persists freeze and unfreeze across reload", async ({ page }) => {
    const cards = new CardsPage(page);
    await cards.goto();
    await expect(cards.heading()).toBeVisible();
    await expect(cards.status()).toHaveText("Active");
    await expect(page.getByText("•••• •••• •••• 4821")).toBeVisible();

    await cards.freeze();
    await expect(cards.status()).toHaveText("Frozen");
    await page.reload();
    await expect(cards.status()).toHaveText("Frozen");

    await cards.unfreeze();
    await expect(cards.status()).toHaveText("Active");
    await page.reload();
    await expect(cards.status()).toHaveText("Active");
  });

  test("updates the monthly spending limit and validates boundaries", async ({ page }) => {
    const cards = new CardsPage(page);
    await cards.goto();
    await cards.updateLimit("2500.00");
    await expect(cards.success()).toHaveText("Spending limit updated.");
    await expect(page.getByText("$2,500.00")).toBeVisible();

    await cards.updateLimit("50.00");
    await expect(cards.error()).toContainText("between $100.00 and $25,000.00");

    await cards.updateLimit("200.00");
    await expect(cards.error()).toContainText("cannot be lower than this month's spend");
  });
});
