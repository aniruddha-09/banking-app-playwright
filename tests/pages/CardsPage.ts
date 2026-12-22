import type { Page } from "@playwright/test";

export class CardsPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto("/cards");
  }

  heading() {
    return this.page.getByRole("heading", { name: "Cards" });
  }

  status() {
    return this.page.getByTestId("card-status");
  }

  async freeze() {
    await this.page.getByRole("button", { name: "Freeze card" }).click();
  }

  async unfreeze() {
    await this.page.getByRole("button", { name: "Unfreeze card" }).click();
  }

  async updateLimit(value: string) {
    await this.page.getByLabel("Monthly spending limit").fill(value);
    await this.page.getByRole("button", { name: "Update limit" }).click();
  }

  error() {
    return this.page.getByRole("alert").filter({ hasText: /\S/ });
  }

  success() {
    return this.page.getByRole("status");
  }
}
