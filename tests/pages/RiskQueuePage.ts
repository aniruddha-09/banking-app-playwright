import type { Page } from "@playwright/test";

export class RiskQueuePage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto("/risk");
  }

  heading() {
    return this.page.getByRole("heading", { name: "Risk Queue" });
  }

  pendingItem(text: string) {
    return this.page.locator("main ul > li").filter({ hasText: text });
  }

  async approve(text: string) {
    await this.pendingItem(text).getByRole("button", { name: "Approve" }).click();
  }

  async reject(text: string) {
    await this.pendingItem(text).getByRole("button", { name: "Reject" }).click();
  }
}
