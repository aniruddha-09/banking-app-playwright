import { test as base, expect } from "@playwright/test";

export const test = base.extend<{ resetStore: void }>({
  resetStore: [
    async ({ request }, use) => {
      const response = await request.post("/api/test/reset");
      expect(response.ok()).toBeTruthy();
      await use();
    },
    { auto: true },
  ],
});

export { expect };
