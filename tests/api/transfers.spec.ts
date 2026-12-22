import type { APIRequestContext } from "@playwright/test";
import { test, expect } from "../fixtures";
import {
  CHECKING_ID,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  SAVINGS_ID,
  SEED_CHECKING_CENTS,
  SEED_SAVINGS_CENTS,
} from "../helpers";
import { accountsResponseSchema, errorResponseSchema, transferResponseSchema } from "../contracts/schemas";

async function login(request: APIRequestContext) {
  const response = await request.post("/api/auth/login", {
    data: { email: DEMO_EMAIL, password: DEMO_PASSWORD },
  });
  expect(response.ok()).toBeTruthy();
}

test.describe("Transfer accounting", () => {
  test.beforeEach(async ({ request }) => {
    await login(request);
  });

  test("debits the source, credits the destination, and writes both ledger rows", async ({ request }) => {
    const response = await request.post("/api/transfers", {
      headers: { "Idempotency-Key": "transfer-happy-path" },
      data: {
        fromAccountId: CHECKING_ID,
        toAccountId: SAVINGS_ID,
        amountCents: 10_000,
        memo: "API transfer",
      },
    });
    expect(response.status()).toBe(201);
    const body = transferResponseSchema.parse(await response.json());
    const checking = body.accounts.find((account) => account.id === CHECKING_ID);
    const savings = body.accounts.find((account) => account.id === SAVINGS_ID);
    expect(checking?.balanceCents).toBe(SEED_CHECKING_CENTS - 10_000);
    expect(savings?.balanceCents).toBe(SEED_SAVINGS_CENTS + 10_000);

    const ledger = await request.get("/api/transactions?category=Transfer");
    const transactions = (await ledger.json()) as { transactions: Array<{ merchant: string; amountCents: number }> };
    expect(transactions.transactions.some((txn) => txn.merchant === "Transfer to High-Yield Savings")).toBeTruthy();
    expect(transactions.transactions.some((txn) => txn.merchant === "Transfer from Everyday Checking")).toBeTruthy();
  });

  test("returns 422 when the source account has insufficient funds", async ({ request }) => {
    const response = await request.post("/api/transfers", {
      data: {
        fromAccountId: CHECKING_ID,
        toAccountId: SAVINGS_ID,
        amountCents: SEED_CHECKING_CENTS + 1,
      },
    });
    expect(response.status()).toBe(422);
    const body = errorResponseSchema.parse(await response.json());
    expect(body.code).toBe("INSUFFICIENT_FUNDS");

    const accounts = accountsResponseSchema.parse(await (await request.get("/api/accounts")).json());
    expect(accounts.accounts.find((account) => account.id === CHECKING_ID)?.balanceCents).toBe(SEED_CHECKING_CENTS);
  });

  test("replays the original result for a repeated idempotency key", async ({ request }) => {
    const payload = {
      fromAccountId: CHECKING_ID,
      toAccountId: SAVINGS_ID,
      amountCents: 5_000,
      memo: "Replay me",
    };
    const first = await request.post("/api/transfers", {
      headers: { "Idempotency-Key": "same-key" },
      data: payload,
    });
    const second = await request.post("/api/transfers", {
      headers: { "Idempotency-Key": "same-key" },
      data: payload,
    });
    expect(first.status()).toBe(201);
    expect(second.status()).toBe(201);
    const firstBody = transferResponseSchema.parse(await first.json());
    const secondBody = transferResponseSchema.parse(await second.json());
    expect(secondBody.transfer.id).toBe(firstBody.transfer.id);

    const accounts = accountsResponseSchema.parse(await (await request.get("/api/accounts")).json());
    expect(accounts.accounts.find((account) => account.id === CHECKING_ID)?.balanceCents).toBe(
      SEED_CHECKING_CENTS - 5_000,
    );
  });
});
