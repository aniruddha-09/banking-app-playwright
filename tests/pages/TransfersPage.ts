import type { Page } from "@playwright/test";

export class TransfersPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto("/transfers");
  }

  heading() {
    return this.page.getByRole("heading", { name: "Transfers" });
  }

  checkingBalance() {
    return this.page.getByTestId("account-balance-checking");
  }

  savingsBalance() {
    return this.page.getByTestId("account-balance-savings");
  }

  async transferToSavings(amount: string, memo = "Playwright transfer") {
    await this.page.getByLabel("From account").selectOption("acc_checking");
    await this.page.getByLabel("My accounts").check();
    await this.page.getByLabel("To account").selectOption("acc_savings");
    await this.page.getByLabel("Amount").fill(amount);
    await this.page.getByLabel("Memo").fill(memo);
    await this.page.getByRole("button", { name: "Transfer money" }).click();
  }

  async fillAmount(amount: string) {
    await this.page.getByLabel("Amount").fill(amount);
  }

  async submit() {
    await this.page.getByRole("button", { name: /Transfer/ }).click();
  }

  error() {
    return this.page.getByRole("alert").filter({ hasText: /\S/ });
  }

  success() {
    return this.page.getByRole("status");
  }
}
