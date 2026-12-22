import type { Account, Transaction } from "./types";
import { formatUsd } from "./money";

function escapeCsv(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}

export function transactionsToCsv(transactions: Transaction[], accounts: Account[]): string {
  const accountName = new Map(accounts.map((account) => [account.id, account.name]));
  const header = ["Date", "Merchant", "Memo", "Category", "Type", "Amount", "Account"];
  const rows = transactions.map((txn) => [
    txn.postedAt,
    txn.merchant,
    txn.memo,
    txn.category,
    txn.type,
    formatUsd(txn.amountCents),
    accountName.get(txn.accountId) ?? txn.accountId,
  ]);

  return [header, ...rows].map((row) => row.map((cell) => escapeCsv(String(cell))).join(",")).join("\n");
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
