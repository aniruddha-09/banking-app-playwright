import type { APIRequestContext } from "@playwright/test";
import { test, expect } from "../fixtures";
import { CHECKING_ID, DEMO_EMAIL, DEMO_PASSWORD, SAVINGS_ID } from "../helpers";

async function login(request: APIRequestContext) {
  const response = await request.post("/api/auth/login", {
    data: { email: DEMO_EMAIL, password: DEMO_PASSWORD },
  });
  expect(response.ok()).toBeTruthy();
}

function percentile(values: number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[index] ?? 0;
}

test.describe("API latency budget", () => {
  test("keeps p95 latency within budget and returns no unexpected 5xx responses", async ({ request }) => {
    await login(request);

    const samples: number[] = [];
    let serverErrors = 0;
    const total = 40;

    for (let index = 0; index < total; index += 1) {
      const started = Date.now();
      const response =
        index % 4 === 0
          ? await request.post("/api/transfers", {
              headers: { "Idempotency-Key": `perf-${index}` },
              data: {
                fromAccountId: CHECKING_ID,
                toAccountId: SAVINGS_ID,
                amountCents: 100,
                memo: `Perf ${index}`,
              },
            })
          : await request.get(index % 2 === 0 ? "/api/accounts" : "/api/ledger/audit");
      samples.push(Date.now() - started);
      if (response.status() >= 500) {
        serverErrors += 1;
      }
      expect(response.status()).toBeLessThan(500);
    }

    expect(serverErrors / total).toBe(0);
    expect(percentile(samples, 95)).toBeLessThan(1500);
  });
});
