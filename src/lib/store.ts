import { ACCOUNT_IDS, CARD_ID, DEMO_USER } from "./constants";
import type { Account, Card, Transaction, Transfer } from "./types";

export type StoreState = {
  accounts: Account[];
  transactions: Transaction[];
  cards: Card[];
  transfers: Transfer[];
  idempotency: Map<string, { fingerprint: string; result: TransferResult }>;
};

export type TransferInput = {
  fromAccountId: string;
  toAccountId?: string;
  recipientName?: string;
  amountCents: number;
  memo?: string;
};

export type TransferResult = {
  transfer: Transfer;
  accounts: Account[];
};

export class StoreError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly extras?: Record<string, number>,
  ) {
    super(message);
  }
}

function daysAgoIso(days: number, hour = 14): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  date.setUTCHours(hour, 12, 0, 0);
  return date.toISOString();
}

function createSeedState(): StoreState {
  const accounts: Account[] = [
    {
      id: ACCOUNT_IDS.checking,
      name: "Everyday Checking",
      type: "checking",
      last4: "4821",
      balanceCents: 1_248_055,
      currency: "USD",
    },
    {
      id: ACCOUNT_IDS.savings,
      name: "High-Yield Savings",
      type: "savings",
      last4: "7730",
      balanceCents: 4_825_000,
      currency: "USD",
    },
  ];

  const transactions: Transaction[] = [
    {
      id: "txn_payroll",
      accountId: ACCOUNT_IDS.checking,
      merchant: "Acme Payroll",
      memo: "Biweekly salary",
      amountCents: 412_500,
      type: "credit",
      category: "Payroll",
      postedAt: daysAgoIso(1, 9),
      status: "posted",
    },
    {
      id: "txn_whole_foods",
      accountId: ACCOUNT_IDS.checking,
      merchant: "Whole Foods Market",
      memo: "Weekly groceries",
      amountCents: 8_642,
      type: "debit",
      category: "Groceries",
      postedAt: daysAgoIso(1, 18),
      status: "posted",
    },
    {
      id: "txn_uber",
      accountId: ACCOUNT_IDS.checking,
      merchant: "Uber",
      memo: "Airport ride",
      amountCents: 3_480,
      type: "debit",
      category: "Transport",
      postedAt: daysAgoIso(2, 7),
      status: "posted",
    },
    {
      id: "txn_netflix",
      accountId: ACCOUNT_IDS.checking,
      merchant: "Netflix",
      memo: "Standard plan",
      amountCents: 1_549,
      type: "debit",
      category: "Entertainment",
      postedAt: daysAgoIso(3, 11),
      status: "posted",
    },
    {
      id: "txn_blue_bottle",
      accountId: ACCOUNT_IDS.checking,
      merchant: "Blue Bottle Coffee",
      memo: "Team coffee",
      amountCents: 1_875,
      type: "debit",
      category: "Dining",
      postedAt: daysAgoIso(3, 16),
      status: "posted",
    },
    {
      id: "txn_coned",
      accountId: ACCOUNT_IDS.checking,
      merchant: "Con Edison",
      memo: "Electric bill",
      amountCents: 12_430,
      type: "debit",
      category: "Utilities",
      postedAt: daysAgoIso(4, 10),
      status: "posted",
    },
    {
      id: "txn_apple",
      accountId: ACCOUNT_IDS.checking,
      merchant: "Apple Store",
      memo: "USB-C cable",
      amountCents: 2_900,
      type: "debit",
      category: "Shopping",
      postedAt: daysAgoIso(5, 13),
      status: "posted",
    },
    {
      id: "txn_cvs",
      accountId: ACCOUNT_IDS.checking,
      merchant: "CVS Pharmacy",
      memo: "Prescription pickup",
      amountCents: 2_215,
      type: "debit",
      category: "Healthcare",
      postedAt: daysAgoIso(6, 15),
      status: "posted",
    },
    {
      id: "txn_interest",
      accountId: ACCOUNT_IDS.savings,
      merchant: "Savings Interest",
      memo: "Monthly APY credit",
      amountCents: 18_640,
      type: "credit",
      category: "Interest",
      postedAt: daysAgoIso(2, 6),
      status: "posted",
    },
    {
      id: "txn_transfer_in",
      accountId: ACCOUNT_IDS.savings,
      merchant: "Transfer from Checking",
      memo: "Emergency fund top-up",
      amountCents: 50_000,
      type: "credit",
      category: "Transfer",
      postedAt: daysAgoIso(8, 12),
      status: "posted",
    },
    {
      id: "txn_sweetgreen",
      accountId: ACCOUNT_IDS.checking,
      merchant: "Sweetgreen",
      memo: "Lunch",
      amountCents: 1_640,
      type: "debit",
      category: "Dining",
      postedAt: daysAgoIso(0, 17),
      status: "pending",
    },
    {
      id: "txn_shell",
      accountId: ACCOUNT_IDS.checking,
      merchant: "Shell",
      memo: "Fuel",
      amountCents: 4_812,
      type: "debit",
      category: "Transport",
      postedAt: daysAgoIso(9, 8),
      status: "posted",
    },
  ];

  const cards: Card[] = [
    {
      id: CARD_ID,
      accountId: ACCOUNT_IDS.checking,
      last4: "4821",
      brand: "Visa",
      holderName: DEMO_USER.name,
      expiry: "09/29",
      frozen: false,
      monthlyLimitCents: 500_000,
      spentThisMonthCents: 124_032,
    },
  ];

  return {
    accounts,
    transactions,
    cards,
    transfers: [],
    idempotency: new Map(),
  };
}

const globalStore = globalThis as typeof globalThis & { __bankingAppStore?: StoreState };

function state(): StoreState {
  if (!globalStore.__bankingAppStore) {
    globalStore.__bankingAppStore = createSeedState();
  }
  return globalStore.__bankingAppStore;
}

export function resetStore(): void {
  globalStore.__bankingAppStore = createSeedState();
}

export function listAccounts(): Account[] {
  return state().accounts.map((account) => ({ ...account }));
}

export function getAccount(accountId: string): Account | undefined {
  const account = state().accounts.find((item) => item.id === accountId);
  return account ? { ...account } : undefined;
}

export function listTransactions(filters?: {
  q?: string;
  type?: string;
  category?: string;
  accountId?: string;
  limit?: number;
}): Transaction[] {
  const query = filters?.q?.trim().toLowerCase() ?? "";
  let rows = [...state().transactions].sort(
    (a, b) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime(),
  );

  if (query) {
    rows = rows.filter(
      (txn) =>
        txn.merchant.toLowerCase().includes(query) || txn.memo.toLowerCase().includes(query),
    );
  }
  if (filters?.type === "credit" || filters?.type === "debit") {
    rows = rows.filter((txn) => txn.type === filters.type);
  }
  if (filters?.category) {
    rows = rows.filter((txn) => txn.category === filters.category);
  }
  if (filters?.accountId) {
    rows = rows.filter((txn) => txn.accountId === filters.accountId);
  }
  if (typeof filters?.limit === "number" && filters.limit > 0) {
    rows = rows.slice(0, filters.limit);
  }
  return rows.map((txn) => ({ ...txn }));
}

export function getMonthlyStats(now = new Date()): {
  monthlyInflowCents: number;
  monthlyOutflowCents: number;
  currency: "USD";
} {
  const month = now.getUTCMonth();
  const year = now.getUTCFullYear();
  let monthlyInflowCents = 0;
  let monthlyOutflowCents = 0;

  for (const txn of state().transactions) {
    const posted = new Date(txn.postedAt);
    if (posted.getUTCMonth() !== month || posted.getUTCFullYear() !== year) {
      continue;
    }
    if (txn.type === "credit") {
      monthlyInflowCents += txn.amountCents;
    } else {
      monthlyOutflowCents += txn.amountCents;
    }
  }

  return { monthlyInflowCents, monthlyOutflowCents, currency: "USD" };
}

export function listCards(): Card[] {
  return state().cards.map((card) => ({ ...card }));
}

export function getCard(cardId: string): Card | undefined {
  const card = state().cards.find((item) => item.id === cardId);
  return card ? { ...card } : undefined;
}

function fingerprintTransfer(input: TransferInput): string {
  return JSON.stringify({
    fromAccountId: input.fromAccountId,
    toAccountId: input.toAccountId ?? null,
    recipientName: input.recipientName?.trim() ?? null,
    amountCents: input.amountCents,
    memo: input.memo?.trim() ?? "",
  });
}

function requirePositiveCents(amountCents: number): void {
  if (!Number.isInteger(amountCents) || amountCents <= 0) {
    throw new StoreError("Amount must be a positive whole number of cents.", 400, "INVALID_AMOUNT");
  }
}

export function createTransfer(input: TransferInput, idempotencyKey?: string): TransferResult {
  const store = state();
  const key = idempotencyKey?.trim();

  if (key) {
    const existing = store.idempotency.get(key);
    if (existing) {
      if (existing.fingerprint !== fingerprintTransfer(input)) {
        throw new StoreError(
          "Idempotency key was reused with a different transfer payload.",
          409,
          "IDEMPOTENCY_CONFLICT",
        );
      }
      return {
        transfer: { ...existing.result.transfer },
        accounts: existing.result.accounts.map((account) => ({ ...account })),
      };
    }
  }

  requirePositiveCents(input.amountCents);

  const from = store.accounts.find((account) => account.id === input.fromAccountId);
  if (!from) {
    throw new StoreError("Source account was not found.", 404, "ACCOUNT_NOT_FOUND");
  }

  const toAccountId = input.toAccountId?.trim();
  const recipientName = input.recipientName?.trim();

  if (!toAccountId && !recipientName) {
    throw new StoreError("Choose a destination account or enter a recipient.", 400, "INVALID_DESTINATION");
  }
  if (toAccountId && recipientName) {
    throw new StoreError("Send to either an account or a recipient, not both.", 400, "INVALID_DESTINATION");
  }
  if (toAccountId && toAccountId === from.id) {
    throw new StoreError("Choose a different destination account.", 400, "INVALID_DESTINATION");
  }

  const to = toAccountId ? store.accounts.find((account) => account.id === toAccountId) : undefined;
  if (toAccountId && !to) {
    throw new StoreError("Destination account was not found.", 404, "ACCOUNT_NOT_FOUND");
  }

  if (from.balanceCents < input.amountCents) {
    throw new StoreError("Insufficient funds", 422, "INSUFFICIENT_FUNDS", {
      availableCents: from.balanceCents,
      requestedCents: input.amountCents,
    });
  }

  const createdAt = new Date().toISOString();
  const transferId = `tr_${crypto.randomUUID()}`;
  const memo = input.memo?.trim() ?? "";

  from.balanceCents -= input.amountCents;

  store.transactions.unshift({
    id: `txn_${crypto.randomUUID()}`,
    accountId: from.id,
    merchant: to ? `Transfer to ${to.name}` : recipientName!,
    memo: memo || (to ? "Internal transfer" : "External transfer"),
    amountCents: input.amountCents,
    type: "debit",
    category: "Transfer",
    postedAt: createdAt,
    status: "posted",
  });

  if (to) {
    to.balanceCents += input.amountCents;
    store.transactions.unshift({
      id: `txn_${crypto.randomUUID()}`,
      accountId: to.id,
      merchant: `Transfer from ${from.name}`,
      memo: memo || "Internal transfer",
      amountCents: input.amountCents,
      type: "credit",
      category: "Transfer",
      postedAt: createdAt,
      status: "posted",
    });
  }

  const transfer: Transfer = {
    id: transferId,
    fromAccountId: from.id,
    toAccountId: to?.id ?? null,
    recipientName: to ? null : recipientName!,
    amountCents: input.amountCents,
    memo,
    createdAt,
  };
  store.transfers.unshift(transfer);

  const result: TransferResult = {
    transfer: { ...transfer },
    accounts: listAccounts(),
  };

  if (key) {
    store.idempotency.set(key, {
      fingerprint: fingerprintTransfer(input),
      result: {
        transfer: { ...transfer },
        accounts: result.accounts.map((account) => ({ ...account })),
      },
    });
  }

  return result;
}

export function updateCard(
  cardId: string,
  patch: { frozen?: boolean; monthlyLimitCents?: number },
): Card {
  const card = state().cards.find((item) => item.id === cardId);
  if (!card) {
    throw new StoreError("Card was not found.", 404, "CARD_NOT_FOUND");
  }

  if (typeof patch.frozen === "boolean") {
    card.frozen = patch.frozen;
  }

  if (typeof patch.monthlyLimitCents === "number") {
    if (!Number.isInteger(patch.monthlyLimitCents)) {
      throw new StoreError("Spending limit must be a whole number of cents.", 400, "INVALID_LIMIT");
    }
    if (patch.monthlyLimitCents < 10_000 || patch.monthlyLimitCents > 2_500_000) {
      throw new StoreError(
        "Spending limit must be between $100.00 and $25,000.00.",
        400,
        "INVALID_LIMIT",
      );
    }
    if (patch.monthlyLimitCents < card.spentThisMonthCents) {
      throw new StoreError(
        "Spending limit cannot be lower than this month's spend.",
        400,
        "LIMIT_BELOW_SPEND",
      );
    }
    card.monthlyLimitCents = patch.monthlyLimitCents;
  }

  return { ...card };
}

export function isTestResetEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.ENABLE_TEST_RESET === "true";
}
