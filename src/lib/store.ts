import { ACCOUNT_IDS, CARD_ID, CLEARING_ACCOUNTS, DEMO_USER } from "./constants";
import { withAccountLocks } from "./lock";
import { evaluateRisk } from "./risk-engine";
import type {
  Account,
  Card,
  JournalEntry,
  LedgerLine,
  RiskRuleHit,
  Transaction,
  Transfer,
  TransferStatus,
} from "./types";

export type StoreState = {
  accounts: Account[];
  transactions: Transaction[];
  cards: Card[];
  transfers: Transfer[];
  journal: JournalEntry[];
  idempotency: Map<string, { fingerprint: string; status: number; result: TransferResult }>;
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
  httpStatus: number;
  replayed: boolean;
};

export type LedgerAudit = {
  balanced: boolean;
  drift: number;
  totalDebitsCents: number;
  totalCreditsCents: number;
  entryCount: number;
  entries: JournalEntry[];
};

export class StoreError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly extras?: Record<string, unknown>,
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

function cloneAccount(account: Account): Account {
  return { ...account };
}

function cloneTransfer(transfer: Transfer): Transfer {
  return { ...transfer, triggeredRules: [...transfer.triggeredRules] };
}

function cloneEntry(entry: JournalEntry): JournalEntry {
  return { ...entry, lines: entry.lines.map((line) => ({ ...line })) };
}

function line(accountId: string, accountName: string, side: LedgerLine["side"], amountCents: number): LedgerLine {
  return { accountId, accountName, side, amountCents };
}

function assertBalanced(lines: LedgerLine[]): void {
  const debits = lines.filter((item) => item.side === "debit").reduce((sum, item) => sum + item.amountCents, 0);
  const credits = lines.filter((item) => item.side === "credit").reduce((sum, item) => sum + item.amountCents, 0);
  if (debits !== credits || debits <= 0) {
    throw new StoreError("Journal entry is not balanced.", 500, "LEDGER_IMBALANCE");
  }
}

function signedDelta(account: Account, entryLine: LedgerLine): number {
  // Customer deposit accounts increase on credit and decrease on debit.
  return entryLine.side === "credit" ? entryLine.amountCents : -entryLine.amountCents;
}

function applyJournal(store: StoreState, entry: JournalEntry): void {
  assertBalanced(entry.lines);
  store.journal.push(entry);
  for (const entryLine of entry.lines) {
    const account = store.accounts.find((item) => item.id === entryLine.accountId);
    if (account) {
      account.balanceCents += signedDelta(account, entryLine);
    }
  }
}

function customerAccount(store: StoreState, accountId: string): Account | undefined {
  return store.accounts.find((account) => account.id === accountId);
}

function sourceCard(store: StoreState, accountId: string): Card | undefined {
  return store.cards.find((card) => card.accountId === accountId);
}

function createSeedState(): StoreState {
  const store: StoreState = {
    accounts: [
      {
        id: ACCOUNT_IDS.checking,
        name: "Everyday Checking",
        type: "checking",
        last4: "4821",
        balanceCents: 0,
        currency: "USD",
        frozen: false,
      },
      {
        id: ACCOUNT_IDS.savings,
        name: "High-Yield Savings",
        type: "savings",
        last4: "7730",
        balanceCents: 0,
        currency: "USD",
        frozen: false,
      },
    ],
    transactions: [],
    cards: [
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
    ],
    transfers: [],
    journal: [],
    idempotency: new Map(),
  };

  const seedTransactions: Transaction[] = [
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

  const posted = seedTransactions.filter((txn) => txn.status === "posted");
  const checkingPostedNet = posted
    .filter((txn) => txn.accountId === ACCOUNT_IDS.checking)
    .reduce((sum, txn) => sum + (txn.type === "credit" ? txn.amountCents : -txn.amountCents), 0);
  const savingsPostedNet = posted
    .filter((txn) => txn.accountId === ACCOUNT_IDS.savings)
    .reduce((sum, txn) => sum + (txn.type === "credit" ? txn.amountCents : -txn.amountCents), 0);

  const openingChecking = 1_248_055 - checkingPostedNet;
  const openingSavings = 4_825_000 - savingsPostedNet;

  applyJournal(store, {
    id: "je_opening",
    transferId: null,
    postedAt: daysAgoIso(30, 8),
    memo: "Opening balances",
    lines: [
      line(CLEARING_ACCOUNTS.equity.id, CLEARING_ACCOUNTS.equity.name, "debit", openingChecking + openingSavings),
      line(ACCOUNT_IDS.checking, "Everyday Checking", "credit", openingChecking),
      line(ACCOUNT_IDS.savings, "High-Yield Savings", "credit", openingSavings),
    ],
  });

  for (const txn of posted) {
    const account = customerAccount(store, txn.accountId)!;
    const clearing = CLEARING_ACCOUNTS.operations;
    const lines =
      txn.type === "credit"
        ? [
            line(clearing.id, clearing.name, "debit", txn.amountCents),
            line(account.id, account.name, "credit", txn.amountCents),
          ]
        : [
            line(account.id, account.name, "debit", txn.amountCents),
            line(clearing.id, clearing.name, "credit", txn.amountCents),
          ];
    applyJournal(store, {
      id: `je_${txn.id}`,
      transferId: null,
      postedAt: txn.postedAt,
      memo: txn.memo,
      lines,
    });
  }

  store.transactions = seedTransactions;
  return store;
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
  return state().accounts.map(cloneAccount);
}

export function getAccount(accountId: string): Account | undefined {
  const account = state().accounts.find((item) => item.id === accountId);
  return account ? cloneAccount(account) : undefined;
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
    if (txn.status !== "posted") {
      continue;
    }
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

export function getLedgerAudit(limit = 25): LedgerAudit {
  const store = state();
  let totalDebitsCents = 0;
  let totalCreditsCents = 0;
  for (const entry of store.journal) {
    for (const entryLine of entry.lines) {
      if (entryLine.side === "debit") {
        totalDebitsCents += entryLine.amountCents;
      } else {
        totalCreditsCents += entryLine.amountCents;
      }
    }
  }
  const drift = totalDebitsCents - totalCreditsCents;
  const entries = [...store.journal]
    .sort((a, b) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime())
    .slice(0, limit)
    .map(cloneEntry);

  return {
    balanced: drift === 0,
    drift,
    totalDebitsCents,
    totalCreditsCents,
    entryCount: store.journal.length,
    entries,
  };
}

export function listRiskQueue(): Transfer[] {
  return state()
    .transfers.filter((transfer) => transfer.status === "pending_review")
    .map(cloneTransfer);
}

export function pendingReviewCount(): number {
  return state().transfers.filter((transfer) => transfer.status === "pending_review").length;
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

function httpStatusFor(status: TransferStatus): number {
  if (status === "pending_review") {
    return 202;
  }
  if (status === "blocked") {
    return 403;
  }
  return 201;
}

function settleTransfer(store: StoreState, transfer: Transfer): void {
  const from = customerAccount(store, transfer.fromAccountId);
  if (!from) {
    throw new StoreError("Source account was not found.", 404, "ACCOUNT_NOT_FOUND");
  }
  if (from.balanceCents < transfer.amountCents) {
    throw new StoreError("Insufficient funds", 422, "INSUFFICIENT_FUNDS", {
      availableCents: from.balanceCents,
      requestedCents: transfer.amountCents,
    });
  }

  const to = transfer.toAccountId ? customerAccount(store, transfer.toAccountId) : undefined;
  if (transfer.toAccountId && !to) {
    throw new StoreError("Destination account was not found.", 404, "ACCOUNT_NOT_FOUND");
  }

  const postedAt = new Date().toISOString();
  const lines: LedgerLine[] = to
    ? [
        line(from.id, from.name, "debit", transfer.amountCents),
        line(to.id, to.name, "credit", transfer.amountCents),
      ]
    : [
        line(from.id, from.name, "debit", transfer.amountCents),
        line(CLEARING_ACCOUNTS.external.id, CLEARING_ACCOUNTS.external.name, "credit", transfer.amountCents),
      ];

  applyJournal(store, {
    id: `je_${crypto.randomUUID()}`,
    transferId: transfer.id,
    postedAt,
    memo: transfer.memo || (to ? "Internal transfer" : "External transfer"),
    lines,
  });

  store.transactions.unshift({
    id: `txn_${crypto.randomUUID()}`,
    accountId: from.id,
    merchant: to ? `Transfer to ${to.name}` : transfer.recipientName!,
    memo: transfer.memo || (to ? "Internal transfer" : "External transfer"),
    amountCents: transfer.amountCents,
    type: "debit",
    category: "Transfer",
    postedAt,
    status: "posted",
  });

  if (to) {
    store.transactions.unshift({
      id: `txn_${crypto.randomUUID()}`,
      accountId: to.id,
      merchant: `Transfer from ${from.name}`,
      memo: transfer.memo || "Internal transfer",
      amountCents: transfer.amountCents,
      type: "credit",
      category: "Transfer",
      postedAt,
      status: "posted",
    });
  }

  transfer.status = "settled";
}

function rememberIdempotency(
  store: StoreState,
  key: string | undefined,
  input: TransferInput,
  result: TransferResult,
): void {
  if (!key) {
    return;
  }
  store.idempotency.set(key, {
    fingerprint: fingerprintTransfer(input),
    status: result.httpStatus,
    result: {
      transfer: cloneTransfer(result.transfer),
      accounts: result.accounts.map(cloneAccount),
      httpStatus: result.httpStatus,
      replayed: false,
    },
  });
}

export async function createTransfer(input: TransferInput, idempotencyKey?: string): Promise<TransferResult> {
  const key = idempotencyKey?.trim();
  const lockIds = [input.fromAccountId, input.toAccountId ?? "acct_external_clearing"];

  return withAccountLocks(lockIds, () => {
    const store = state();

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
          transfer: cloneTransfer(existing.result.transfer),
          accounts: listAccounts(),
          httpStatus: existing.status,
          replayed: true,
        };
      }
    }

    requirePositiveCents(input.amountCents);

    const from = customerAccount(store, input.fromAccountId);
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

    const to = toAccountId ? customerAccount(store, toAccountId) : undefined;
    if (toAccountId && !to) {
      throw new StoreError("Destination account was not found.", 404, "ACCOUNT_NOT_FOUND");
    }

    const risk = evaluateRisk({
      source: from,
      sourceCard: sourceCard(store, from.id),
      recipientName,
      amountCents: input.amountCents,
      recentTransfers: store.transfers,
    });

    if (risk.decision === "block") {
      throw new StoreError("Transfer blocked by risk controls.", 403, "TRANSFER_BLOCKED", {
        decision: risk.decision,
        riskScore: risk.riskScore,
        triggeredRules: risk.triggeredRules,
      });
    }

    if (from.balanceCents < input.amountCents) {
      throw new StoreError("Insufficient funds", 422, "INSUFFICIENT_FUNDS", {
        availableCents: from.balanceCents,
        requestedCents: input.amountCents,
      });
    }

    const createdAt = new Date().toISOString();
    const transfer: Transfer = {
      id: `tr_${crypto.randomUUID()}`,
      fromAccountId: from.id,
      toAccountId: to?.id ?? null,
      recipientName: to ? null : recipientName!,
      amountCents: input.amountCents,
      memo: input.memo?.trim() ?? "",
      createdAt,
      status: risk.decision === "review" ? "pending_review" : "settled",
      riskScore: risk.riskScore,
      triggeredRules: risk.triggeredRules.map((rule: RiskRuleHit) => rule.label),
    };

    if (risk.decision === "review") {
      store.transfers.unshift(transfer);
      store.transactions.unshift({
        id: `txn_${crypto.randomUUID()}`,
        accountId: from.id,
        merchant: to ? `Transfer to ${to.name}` : recipientName!,
        memo: transfer.memo || "Held for risk review",
        amountCents: transfer.amountCents,
        type: "debit",
        category: "Transfer",
        postedAt: createdAt,
        status: "pending_review",
      });
    } else {
      store.transfers.unshift(transfer);
      settleTransfer(store, transfer);
    }

    const result: TransferResult = {
      transfer: cloneTransfer(transfer),
      accounts: listAccounts(),
      httpStatus: httpStatusFor(transfer.status),
      replayed: false,
    };
    rememberIdempotency(store, key, input, result);
    return result;
  });
}

export async function approveRiskTransfer(transferId: string): Promise<TransferResult> {
  const existing = state().transfers.find((transfer) => transfer.id === transferId);
  if (!existing) {
    throw new StoreError("Risk queue item was not found.", 404, "RISK_ITEM_NOT_FOUND");
  }

  return withAccountLocks([existing.fromAccountId, existing.toAccountId ?? "acct_external_clearing"], () => {
    const store = state();
    const transfer = store.transfers.find((item) => item.id === transferId);
    if (!transfer) {
      throw new StoreError("Risk queue item was not found.", 404, "RISK_ITEM_NOT_FOUND");
    }
    if (transfer.status !== "pending_review") {
      throw new StoreError("Only pending review transfers can be approved.", 409, "RISK_ITEM_NOT_PENDING");
    }

    settleTransfer(store, transfer);
    store.transactions = store.transactions.filter(
      (txn) => !(txn.status === "pending_review" && txn.amountCents === transfer.amountCents && txn.accountId === transfer.fromAccountId && txn.postedAt === transfer.createdAt),
    );

    return {
      transfer: cloneTransfer(transfer),
      accounts: listAccounts(),
      httpStatus: 200,
      replayed: false,
    };
  });
}

export async function rejectRiskTransfer(transferId: string): Promise<TransferResult> {
  const existing = state().transfers.find((transfer) => transfer.id === transferId);
  if (!existing) {
    throw new StoreError("Risk queue item was not found.", 404, "RISK_ITEM_NOT_FOUND");
  }

  return withAccountLocks([existing.fromAccountId], () => {
    const store = state();
    const transfer = store.transfers.find((item) => item.id === transferId);
    if (!transfer) {
      throw new StoreError("Risk queue item was not found.", 404, "RISK_ITEM_NOT_FOUND");
    }
    if (transfer.status !== "pending_review") {
      throw new StoreError("Only pending review transfers can be rejected.", 409, "RISK_ITEM_NOT_PENDING");
    }

    transfer.status = "rejected";
    for (const txn of store.transactions) {
      if (
        txn.status === "pending_review" &&
        txn.accountId === transfer.fromAccountId &&
        txn.amountCents === transfer.amountCents &&
        txn.postedAt === transfer.createdAt
      ) {
        txn.status = "rejected";
      }
    }

    return {
      transfer: cloneTransfer(transfer),
      accounts: listAccounts(),
      httpStatus: 200,
      replayed: false,
    };
  });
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
