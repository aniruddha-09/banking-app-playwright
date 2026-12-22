import { test, expect } from "../fixtures";
import { DEMO_EMAIL, DEMO_PASSWORD } from "../helpers";
import { errorResponseSchema, sessionResponseSchema } from "../contracts/schemas";

test.describe("API authentication guards", () => {
  test("rejects unauthenticated account reads", async ({ request }) => {
    const response = await request.get("/api/accounts");
    expect(response.status()).toBe(401);
    errorResponseSchema.parse(await response.json());
  });

  test("rejects unauthenticated transfers, cards, and transactions", async ({ request }) => {
    const transfers = await request.post("/api/transfers", {
      data: { fromAccountId: "acc_checking", toAccountId: "acc_savings", amountCents: 1000 },
    });
    const cards = await request.get("/api/cards");
    const transactions = await request.get("/api/transactions");
    expect(transfers.status()).toBe(401);
    expect(cards.status()).toBe(401);
    expect(transactions.status()).toBe(401);
  });

  test("creates a session for valid demo credentials", async ({ request }) => {
    const login = await request.post("/api/auth/login", {
      data: { email: DEMO_EMAIL, password: DEMO_PASSWORD },
    });
    expect(login.ok()).toBeTruthy();
    sessionResponseSchema.parse(await login.json());

    const session = await request.get("/api/auth/session");
    expect(session.ok()).toBeTruthy();
    sessionResponseSchema.parse(await session.json());
  });
});
