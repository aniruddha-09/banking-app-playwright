import type { APIRequestContext } from "@playwright/test";
import { test, expect } from "../fixtures";
import { CHECKING_ID, DEMO_EMAIL, DEMO_PASSWORD, SAVINGS_ID, SEED_CHECKING_CENTS } from "../helpers";
import { accountsResponseSchema, ledgerAuditSchema } from "../contracts/schemas";

async function login(request: APIRequestContext) {
  const response = await request.post("/api/auth/login", {
    data: { email: DEMO_EMAIL, password: DEMO_PASSWORD },
  });
  expect(response.ok()).toBeTruthy();
}

test.describe("Transfer concurrency", () => {
  test("serializes 32 parallel transfers so the source account cannot double-spend", async ({ request }) => {
    await login(request);

    const amountCents = 50_000;
    const attempts = 32;
    const expectedSuccesses = Math.floor(SEED_CHECKING_CENTS / amountCents);
    expect(expectedSuccesses * amountCents).toBeLessThan(SEED_CHECKING_CENTS);
    expect(attempts * amountCents).toBeGreaterThan(SEED_CHECKING_CENTS);

    const auditBefore = ledgerAuditSchema.parse(await (await request.get("/api/ledger/audit")).json());

    const responses = await Promise.all(
      Array.from({ length: attempts }, (_, index) =>
        request.post("/api/transfers", {
          headers: { "Idempotency-Key": `concurrent-${index}` },
          data: {
            fromAccountId: CHECKING_ID,
            toAccountId: SAVINGS_ID,
            amountCents,
            memo: `Concurrent ${index}`,
          },
        }),
      ),
    );

    const statuses = responses.map((response) => response.status());
    const succeeded = statuses.filter((status) => status === 201).length;
    const rejected = statuses.filter((status) => status === 422).length;
    expect(succeeded).toBe(expectedSuccesses);
    expect(rejected).toBe(attempts - expectedSuccesses);
    expect(statuses.every((status) => status === 201 || status === 422)).toBeTruthy();

    const accounts = accountsResponseSchema.parse(await (await request.get("/api/accounts")).json());
    const checking = accounts.accounts.find((account) => account.id === CHECKING_ID);
    expect(checking?.balanceCents).toBe(SEED_CHECKING_CENTS - succeeded * amountCents);
    expect(checking?.balanceCents).toBeGreaterThanOrEqual(0);

    const audit = ledgerAuditSchema.parse(await (await request.get("/api/ledger/audit")).json());
    expect(audit.balanced).toBe(true);
    expect(audit.drift).toBe(0);
    expect(audit.entryCount).toBe(auditBefore.entryCount + succeeded);
  });
});
