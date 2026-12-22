export const SESSION_COOKIE = "ba_session";
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const APP_NAME = "Fintech Banking App";
export const APP_TITLE = "Fintech Banking App";

export const DEMO_USER = {
  id: "user_alex",
  email: "alex.chen@demo.bank",
  password: "DemoPass123!",
  name: "Alex Chen",
} as const;

export const ACCOUNT_IDS = {
  checking: "acc_checking",
  savings: "acc_savings",
} as const;

export const CLEARING_ACCOUNTS = {
  equity: { id: "acct_opening_equity", name: "Opening equity" },
  external: { id: "acct_external_clearing", name: "External clearing" },
  operations: { id: "acct_operations_clearing", name: "Operations clearing" },
} as const;

export const CARD_ID = "card_debit";

export const TRANSACTION_CATEGORIES = [
  "Payroll",
  "Groceries",
  "Dining",
  "Transport",
  "Entertainment",
  "Utilities",
  "Shopping",
  "Transfer",
  "Interest",
  "Healthcare",
] as const;

export const CARD_LIMIT_MIN_CENTS = 10_000;
export const CARD_LIMIT_MAX_CENTS = 2_500_000;
export const HIGH_VALUE_REVIEW_CENTS = 250_000;
