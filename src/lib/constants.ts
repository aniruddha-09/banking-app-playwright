export const SESSION_COOKIE = "ba_session";
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const APP_NAME = "Fintech Banking App";
export const APP_TITLE = "Banking App & Playwright E2E Suite";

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
