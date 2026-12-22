import { test, expect } from "../fixtures";
import { DEMO_EMAIL, DEMO_PASSWORD } from "../helpers";
import { DashboardPage } from "../pages/DashboardPage";
import { LoginPage } from "../pages/LoginPage";

test.describe("Authentication", () => {
  test("signs in with valid demo credentials", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await expect(page.getByText(DEMO_EMAIL)).toBeVisible();
    await loginPage.login(DEMO_EMAIL, DEMO_PASSWORD);
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(new DashboardPage(page).heading()).toBeVisible();
  });

  test("shows an error for invalid credentials", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(DEMO_EMAIL, "wrong-password");
    await expect(loginPage.error()).toHaveText("Invalid email or password.");
    await expect(page).toHaveURL(/\/login/);
  });

  test("redirects unauthenticated visitors away from protected routes", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });

  test("logs out and blocks the dashboard afterwards", async ({ page }) => {
    const loginPage = new LoginPage(page);
    const dashboard = new DashboardPage(page);
    await loginPage.goto();
    await loginPage.login(DEMO_EMAIL, DEMO_PASSWORD);
    await expect(dashboard.heading()).toBeVisible();
    await dashboard.logout();
    await expect(page).toHaveURL(/\/login/);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });
});
