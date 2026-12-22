import type { Page } from "@playwright/test";

export class DashboardPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto("/dashboard");
  }

  heading() {
    return this.page.getByRole("heading", { name: "Dashboard" });
  }

  checkingBalance() {
    return this.page.getByTestId("account-balance-checking");
  }

  savingsBalance() {
    return this.page.getByTestId("account-balance-savings");
  }

  loading() {
    return this.page.getByRole("status");
  }

  error() {
    return this.page.getByRole("alert").filter({ hasText: /\S/ });
  }

  retry() {
    return this.page.getByRole("button", { name: "Retry" });
  }

  async logout() {
    await this.page.getByRole("button", { name: "Log out" }).click();
  }
}
