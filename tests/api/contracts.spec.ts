import { test, expect } from "../fixtures";
import { CARD_ID, DEMO_EMAIL, DEMO_PASSWORD } from "../helpers";
import {
  accountsResponseSchema,
  cardResponseSchema,
  cardsResponseSchema,
  ledgerAuditSchema,
  riskQueueSchema,
  sessionResponseSchema,
  statsResponseSchema,
  transactionsResponseSchema,
} from "../contracts/schemas";

test.describe("API response contracts", () => {
  test.beforeEach(async ({ request }) => {
    await request.post("/api/auth/login", {
      data: { email: DEMO_EMAIL, password: DEMO_PASSWORD },
    });
  });

  test("matches Zod schemas for session, accounts, transactions, stats, and cards", async ({ request }) => {
    sessionResponseSchema.parse(await (await request.get("/api/auth/session")).json());
    accountsResponseSchema.parse(await (await request.get("/api/accounts")).json());
    transactionsResponseSchema.parse(await (await request.get("/api/transactions")).json());
    statsResponseSchema.parse(await (await request.get("/api/stats")).json());
    cardsResponseSchema.parse(await (await request.get("/api/cards")).json());
    ledgerAuditSchema.parse(await (await request.get("/api/ledger/audit")).json());
    riskQueueSchema.parse(await (await request.get("/api/risk-queue")).json());
  });

  test("matches the card update contract", async ({ request }) => {
    const response = await request.patch(`/api/cards/${CARD_ID}`, {
      data: { frozen: true },
    });
    expect(response.ok()).toBeTruthy();
    const body = cardResponseSchema.parse(await response.json());
    expect(body.card.frozen).toBe(true);
  });
});
