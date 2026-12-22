import { StatusPill, transactionStatusLabel } from "@/components/StatusPill";
import { formatDate, formatSignedUsd } from "@/lib/money";
import type { Account, Transaction } from "@/lib/types";

export function TransactionsTable({
  transactions,
  accounts,
  caption,
}: {
  transactions: Transaction[];
  accounts: Account[];
  caption: string;
}) {
  const accountName = new Map(accounts.map((account) => [account.id, account.name]));

  if (transactions.length === 0) {
    return (
      <p className="rounded-lg border border-line bg-white px-4 py-8 text-center text-sm text-muted">
        No transactions match the current filters.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-white">
      <table className="min-w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-line bg-background text-xs uppercase tracking-wide text-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">
              Date
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Merchant
            </th>
            <th scope="col" className="hidden px-4 py-3 font-medium sm:table-cell">
              Category
            </th>
            <th scope="col" className="hidden px-4 py-3 font-medium md:table-cell">
              Account
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Status
            </th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((txn) => (
            <tr key={txn.id} className="border-b border-line last:border-0">
              <td className="whitespace-nowrap px-4 py-3 text-muted">{formatDate(txn.postedAt)}</td>
              <td className="px-4 py-3">
                <p className="font-medium text-foreground">{txn.merchant}</p>
                <p className="text-xs text-muted">{txn.memo}</p>
                <p className="text-xs text-muted sm:hidden">{txn.category}</p>
              </td>
              <td className="hidden px-4 py-3 sm:table-cell">{txn.category}</td>
              <td className="hidden px-4 py-3 text-muted md:table-cell">
                {accountName.get(txn.accountId) ?? txn.accountId}
              </td>
              <td className="px-4 py-3">
                <StatusPill label={transactionStatusLabel(txn.status)} />
              </td>
              <td
                className={`money whitespace-nowrap px-4 py-3 text-right font-medium ${
                  txn.type === "credit" ? "text-credit" : "text-foreground"
                }`}
              >
                {formatSignedUsd(txn.amountCents, txn.type)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
