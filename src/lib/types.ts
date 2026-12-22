export type AccountType = "checking" | "savings";
export type TransactionType = "credit" | "debit";
export type TransactionStatus = "posted" | "pending";
export type CardBrand = "Visa";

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
};

export type SessionUser = User;

export type ApiErrorBody = {
  error: string;
  code?: string;
};
