import type { APIRequestContext } from "@playwright/test";
import { test, expect } from "../fixtures";
import { CHECKING_ID, DEMO_EMAIL, DEMO_PASSWORD, SAVINGS_ID, SEED_CHECKING_CENTS } from "../helpers";
import {
  accountsResponseSchema,
  errorResponseSchema,
  ledgerAuditSchema,
  riskQueueSchema,
  transferResponseSchema,
} from "../contracts/schemas";

async function login(request: APIRequestContext) {
  const response = await request.post("/api/auth/login", {
    data: { email: DEMO_EMAIL, password: DEMO_PASSWORD },
  });
  expect(response.ok()).toBeTruthy();
}

test.describe("Risk engine API", () => {
  test.beforeEach(async ({ request }) => {
    await login(request);
  });

  test("auto-approves a normal transfer and keeps the ledger balanced", async ({ request }) => {
    const response = await request.post("/api/transfers", {
      data: {
        fromAccountId: CHECKING_ID,
        toAccountId: SAVINGS_ID,
        amountCents: 12_500,
        memo: "Auto approve",
      },
    });
    expect(response.status()).toBe(201);
    const body = transferResponseSchema.parse(await response.json());
    expect(body.transfer.status).toBe("settled");

    const audit = ledgerAuditSchema.parse(await (await request.get("/api/ledger/audit")).json());
    expect(audit.balanced).toBe(true);
    expect(audit.drift).toBe(0);
  });

  test("holds a high-value transfer for review without debiting balances", async ({ request }) => {
    const response = await request.post("/api/transfers", {
      data: {
        fromAccountId: CHECKING_ID,
        toAccountId: SAVINGS_ID,
        amountCents: 250_000,
        memo: "High value hold",
      },
    });
    expect(response.status()).toBe(202);
    const body = transferResponseSchema.parse(await response.json());
    expect(body.transfer.status).toBe("pending_review");
    expect(body.transfer.triggeredRules).toContain("High-value transfer");

    const accounts = accountsResponseSchema.parse(await (await request.get("/api/accounts")).json());
    expect(accounts.accounts.find((account) => account.id === CHECKING_ID)?.balanceCents).toBe(SEED_CHECKING_CENTS);

    const queue = riskQueueSchema.parse(await (await request.get("/api/risk-queue")).json());
    expect(queue.pendingCount).toBe(1);
    expect(queue.items[0]?.id).toBe(body.transfer.id);
  });

  test("approves a queued transfer into the double-entry ledger", async ({ request }) => {
    const created = await request.post("/api/transfers", {
      data: {
        fromAccountId: CHECKING_ID,
        toAccountId: SAVINGS_ID,
        amountCents: 250_000,
        memo: "Approve me",
      },
    });
    const pending = transferResponseSchema.parse(await created.json());

    const approved = await request.post(`/api/risk-queue/${pending.transfer.id}/approve`);
    expect(approved.ok()).toBeTruthy();
    const body = transferResponseSchema.parse(await approved.json());
    expect(body.transfer.status).toBe("settled");
    expect(body.accounts.find((account) => account.id === CHECKING_ID)?.balanceCents).toBe(
      SEED_CHECKING_CENTS - 250_000,
    );

    const audit = ledgerAuditSchema.parse(await (await request.get("/api/ledger/audit")).json());
    expect(audit.balanced).toBe(true);
    expect(audit.drift).toBe(0);
  });

  test("rejects a queued transfer without mutating balances", async ({ request }) => {
    const created = await request.post("/api/transfers", {
      data: {
        fromAccountId: CHECKING_ID,
        toAccountId: SAVINGS_ID,
        amountCents: 300_000,
        memo: "Reject me",
      },
    });
    const pending = transferResponseSchema.parse(await created.json());
    const rejected = await request.post(`/api/risk-queue/${pending.transfer.id}/reject`);
    expect(rejected.ok()).toBeTruthy();
    const body = transferResponseSchema.parse(await rejected.json());
    expect(body.transfer.status).toBe("rejected");

    const accounts = accountsResponseSchema.parse(await (await request.get("/api/accounts")).json());
    expect(accounts.accounts.find((account) => account.id === CHECKING_ID)?.balanceCents).toBe(SEED_CHECKING_CENTS);
  });

  test("flags a velocity burst on the fourth transfer within 60 seconds", async ({ request }) => {
    for (let index = 0; index < 3; index += 1) {
      const response = await request.post("/api/transfers", {
        data: {
        fromAccountId: CHECKING_ID,
        recipientName: "Northwind Traders",
        amountCents: 1_000,
        memo: `Velocity ${index}`,
        },
      });
      expect(response.status()).toBe(201);
    }

    const flagged = await request.post("/api/transfers", {
      data: {
        fromAccountId: CHECKING_ID,
        recipientName: "Northwind Traders",
        amountCents: 1_000,
        memo: "Velocity burst",
      },
    });
    expect(flagged.status()).toBe(202);
    const body = transferResponseSchema.parse(await flagged.json());
    expect(body.transfer.status).toBe("pending_review");
    expect(body.transfer.triggeredRules).toContain("Velocity burst");
  });

  test("blocks sanctioned recipients without mutating balances", async ({ request }) => {
    const response = await request.post("/api/transfers", {
      data: {
        fromAccountId: CHECKING_ID,
        recipientName: "offshore-shell holdings",
        amountCents: 5_000,
        memo: "Blocked recipient",
      },
    });
    expect(response.status()).toBe(403);
    const body = errorResponseSchema.parse(await response.json());
    expect(body.code).toBe("TRANSFER_BLOCKED");

    const accounts = accountsResponseSchema.parse(await (await request.get("/api/accounts")).json());
    expect(accounts.accounts.find((account) => account.id === CHECKING_ID)?.balanceCents).toBe(SEED_CHECKING_CENTS);
  });
});
