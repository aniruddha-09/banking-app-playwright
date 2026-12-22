import { mkdirSync } from "node:fs";
import { test as setup, expect } from "@playwright/test";
import { DEMO_EMAIL, DEMO_PASSWORD } from "./helpers";
import { LoginPage } from "./pages/LoginPage";

const authFile = "playwright/.auth/user.json";

setup("authenticate demo user", async ({ page, request }) => {
  mkdirSync("playwright/.auth", { recursive: true });
  const reset = await request.post("/api/test/reset");
  expect(reset.ok()).toBeTruthy();

  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(DEMO_EMAIL, DEMO_PASSWORD);
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await page.context().storageState({ path: authFile });
});
