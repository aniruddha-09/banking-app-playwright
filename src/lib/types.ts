export type AccountType = "checking" | "savings";
export type TransactionType = "credit" | "debit";
export type TransactionStatus = "posted" | "pending" | "pending_review" | "rejected" | "blocked";
export type CardBrand = "Visa";
export type TransferStatus = "settled" | "pending_review" | "rejected" | "blocked";
export type RiskDecision = "approve" | "review" | "block";
export type LedgerSide = "debit" | "credit";

export type User = {
  id: string;
  email: string;
  name: string;
};

export type Account = {
  id: string;
  name: string;
  type: AccountType;
  last4: string;
  balanceCents: number;
  currency: "USD";
  frozen: boolean;
};

export type Transaction = {
  id: string;
  accountId: string;
  merchant: string;
  memo: string;
  amountCents: number;
  type: TransactionType;
  category: string;
  postedAt: string;
  status: TransactionStatus;
};

export type Card = {
  id: string;
  accountId: string;
  last4: string;
  brand: CardBrand;
  holderName: string;
  expiry: string;
  frozen: boolean;
  monthlyLimitCents: number;
  spentThisMonthCents: number;
};

export type Transfer = {
  id: string;
  fromAccountId: string;
  toAccountId: string | null;
  recipientName: string | null;
  amountCents: number;
  memo: string;
  createdAt: string;
  status: TransferStatus;
  riskScore: number;
  triggeredRules: string[];
};

export type LedgerLine = {
  accountId: string;
  accountName: string;
  side: LedgerSide;
  amountCents: number;
};

export type JournalEntry = {
  id: string;
  transferId: string | null;
  postedAt: string;
  memo: string;
  lines: LedgerLine[];
};

export type RiskRuleHit = {
  id: string;
  label: string;
  detail: string;
};

export type RiskEvaluation = {
  decision: RiskDecision;
  riskScore: number;
  triggeredRules: RiskRuleHit[];
};

export type SessionUser = User;

export type ApiErrorBody = {
  error: string;
  code?: string;
};
