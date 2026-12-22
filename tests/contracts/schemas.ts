import { z } from "zod";

export const userSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string(),
});

export const sessionResponseSchema = z.object({
  user: userSchema,
});

export const accountSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(["checking", "savings"]),
  last4: z.string().length(4),
  balanceCents: z.number().int(),
  currency: z.literal("USD"),
  frozen: z.boolean(),
});

export const accountsResponseSchema = z.object({
  accounts: z.array(accountSchema).min(2),
});

export const transactionSchema = z.object({
  id: z.string(),
  accountId: z.string(),
  merchant: z.string(),
  memo: z.string(),
  amountCents: z.number().int().positive(),
  type: z.enum(["credit", "debit"]),
  category: z.string(),
  postedAt: z.string(),
  status: z.enum(["posted", "pending", "pending_review", "rejected", "blocked"]),
});

export const transactionsResponseSchema = z.object({
  transactions: z.array(transactionSchema),
  total: z.number().int().nonnegative(),
});

export const statsResponseSchema = z.object({
  monthlyInflowCents: z.number().int().nonnegative(),
  monthlyOutflowCents: z.number().int().nonnegative(),
  currency: z.literal("USD"),
});

export const cardSchema = z.object({
  id: z.string(),
  accountId: z.string(),
  last4: z.string().length(4),
  brand: z.literal("Visa"),
  holderName: z.string(),
  expiry: z.string(),
  frozen: z.boolean(),
  monthlyLimitCents: z.number().int().positive(),
  spentThisMonthCents: z.number().int().nonnegative(),
});

export const cardsResponseSchema = z.object({
  cards: z.array(cardSchema).min(1),
});

export const cardResponseSchema = z.object({
  card: cardSchema,
});

export const transferSchema = z.object({
  id: z.string(),
  fromAccountId: z.string(),
  toAccountId: z.string().nullable(),
  recipientName: z.string().nullable(),
  amountCents: z.number().int().positive(),
  memo: z.string(),
  createdAt: z.string(),
  status: z.enum(["settled", "pending_review", "rejected", "blocked"]),
  riskScore: z.number().int().nonnegative(),
  triggeredRules: z.array(z.string()),
});

export const transferResponseSchema = z.object({
  transfer: transferSchema,
  accounts: z.array(accountSchema).min(2),
});

export const ledgerLineSchema = z.object({
  accountId: z.string(),
  accountName: z.string(),
  side: z.enum(["debit", "credit"]),
  amountCents: z.number().int().positive(),
});

export const journalEntrySchema = z.object({
  id: z.string(),
  transferId: z.string().nullable(),
  postedAt: z.string(),
  memo: z.string(),
  lines: z.array(ledgerLineSchema).min(2),
});

export const ledgerAuditSchema = z.object({
  balanced: z.boolean(),
  drift: z.number().int(),
  totalDebitsCents: z.number().int().nonnegative(),
  totalCreditsCents: z.number().int().nonnegative(),
  entryCount: z.number().int().nonnegative(),
  entries: z.array(journalEntrySchema),
});

export const riskQueueSchema = z.object({
  items: z.array(transferSchema),
  pendingCount: z.number().int().nonnegative(),
});

export const errorResponseSchema = z.object({
  error: z.string(),
  code: z.string().optional(),
});
