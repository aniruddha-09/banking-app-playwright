import type { Page } from "@playwright/test";

export class TransactionsPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto("/transactions");
  }

  heading() {
    return this.page.getByRole("heading", { name: "Ledger & Audit" });
  }

  async search(query: string) {
    await this.page.getByLabel("Search transactions").fill(query);
  }

  async filterByType(type: "All types" | "Credit" | "Debit") {
    await this.page.getByLabel("Type").selectOption({ label: type });
  }

  async filterByCategory(category: string) {
    await this.page.getByLabel("Category").selectOption({ label: category });
  }

  merchant(name: string) {
    return this.page.getByText(name, { exact: true });
  }

  async exportCsv() {
    const downloadPromise = this.page.waitForEvent("download");
    await this.page.getByRole("button", { name: "Export CSV" }).click();
    return downloadPromise;
  }
}
