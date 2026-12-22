import type { APIRequestContext } from "@playwright/test";
import { test, expect } from "../fixtures";
import { CHECKING_ID, DEMO_EMAIL, DEMO_PASSWORD, SAVINGS_ID } from "../helpers";
import { errorResponseSchema, transferResponseSchema } from "../contracts/schemas";

async function login(request: APIRequestContext) {
  const response = await request.post("/api/auth/login", {
    data: { email: DEMO_EMAIL, password: DEMO_PASSWORD },
  });
  expect(response.ok()).toBeTruthy();
}

test.describe("Chaos injection API", () => {
  test.beforeEach(async ({ request }) => {
    await login(request);
  });

  test("honors clamped latency on account reads", async ({ request }) => {
    const started = Date.now();
    const response = await request.get("/api/accounts", {
      headers: { "x-chaos-latency-ms": "800" },
    });
    expect(response.ok()).toBeTruthy();
    expect(Date.now() - started).toBeGreaterThanOrEqual(750);
  });

  test("forces a 500 on the next transfer and allows a clean retry", async ({ request }) => {
    const failed = await request.post("/api/transfers", {
      headers: { "x-chaos-force-status": "500" },
      data: {
        fromAccountId: CHECKING_ID,
        toAccountId: SAVINGS_ID,
        amountCents: 2_500,
      },
    });
    expect(failed.status()).toBe(500);
    errorResponseSchema.parse(await failed.json());

    const retry = await request.post("/api/transfers", {
      data: {
        fromAccountId: CHECKING_ID,
        toAccountId: SAVINGS_ID,
        amountCents: 2_500,
      },
    });
    expect(retry.status()).toBe(201);
    transferResponseSchema.parse(await retry.json());
  });

  test("replays an idempotent transfer and sets Idempotent-Replayed", async ({ request }) => {
    const payload = {
      fromAccountId: CHECKING_ID,
      toAccountId: SAVINGS_ID,
      amountCents: 3_300,
      memo: "Replay header",
    };
    const first = await request.post("/api/transfers", {
      headers: { "Idempotency-Key": "chaos-replay" },
      data: payload,
    });
    const second = await request.post("/api/transfers", {
      headers: { "Idempotency-Key": "chaos-replay" },
      data: payload,
    });
    expect(first.status()).toBe(201);
    expect(second.status()).toBe(201);
    expect(second.headers()["idempotent-replayed"]).toBe("true");
    const firstBody = transferResponseSchema.parse(await first.json());
    const secondBody = transferResponseSchema.parse(await second.json());
    expect(secondBody.transfer.id).toBe(firstBody.transfer.id);
  });
});
