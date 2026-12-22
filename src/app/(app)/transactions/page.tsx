"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { ErrorBanner } from "@/components/ErrorBanner";
import { LoadingState } from "@/components/LoadingState";
import { TransactionsTable } from "@/components/TransactionsTable";
import { api, ApiError } from "@/lib/client-api";
import { TRANSACTION_CATEGORIES } from "@/lib/constants";
import { downloadCsv, transactionsToCsv } from "@/lib/csv";
import { formatUsd } from "@/lib/money";
import type { Account, JournalEntry, Transaction } from "@/lib/types";

type AuditResponse = {
  balanced: boolean;
  drift: number;
  totalDebitsCents: number;
  totalCreditsCents: number;
  entryCount: number;
  entries: JournalEntry[];
};

export default function TransactionsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [audit, setAudit] = useState<AuditResponse | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [accountsRes, transactionsRes, auditRes] = await Promise.all([
        api<{ accounts: Account[] }>("/api/accounts"),
        api<{ transactions: Transaction[] }>("/api/transactions"),
        api<AuditResponse>("/api/ledger/audit"),
      ]);
      setAccounts(accountsRes.accounts);
      setTransactions(transactionsRes.transactions);
      setAudit(auditRes);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load the ledger.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return transactions.filter((txn) => {
      const matchesQuery =
        !needle || txn.merchant.toLowerCase().includes(needle) || txn.memo.toLowerCase().includes(needle);
      const matchesType = type === "all" || txn.type === type;
      const matchesCategory = category === "all" || txn.category === category;
      return matchesQuery && matchesType && matchesCategory;
    });
  }, [transactions, query, type, category]);

  function exportCsv() {
    downloadCsv("transactions.csv", transactionsToCsv(filtered, accounts));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Ledger & Audit</h1>
          <p className="text-sm text-muted">Search the customer ledger and inspect balanced journal entries.</p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={filtered.length === 0}
          className="inline-flex h-10 items-center justify-center rounded-md border border-line bg-white px-4 text-sm font-medium hover:bg-background disabled:opacity-60"
        >
          Export CSV
        </button>
      </div>

      {audit ? (
        <section
          aria-label="Ledger invariant"
          className={`rounded-lg border px-4 py-3 ${
            audit.balanced ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50"
          }`}
        >
          <p className="text-sm font-semibold" data-testid="ledger-invariant">
            {audit.balanced ? "BALANCED · $0.00 drift" : `OUT OF BALANCE · ${formatUsd(Math.abs(audit.drift))} drift`}
          </p>
          <dl className="mt-3 grid gap-3 sm:grid-cols-3">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Total debits</dt>
              <dd className="money text-sm font-medium">{formatUsd(audit.totalDebitsCents)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Total credits</dt>
              <dd className="money text-sm font-medium">{formatUsd(audit.totalCreditsCents)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Journal entries</dt>
              <dd className="money text-sm font-medium">{audit.entryCount}</dd>
            </div>
          </dl>
        </section>
      ) : null}

      <div className="grid gap-3 rounded-lg border border-line bg-white p-4 md:grid-cols-3">
        <div>
          <label htmlFor="search-transactions" className="mb-1 block text-sm font-medium">
            Search transactions
          </label>
          <input
            id="search-transactions"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Merchant or memo"
            className="h-11 w-full rounded-md border border-line px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="transaction-type" className="mb-1 block text-sm font-medium">
            Type
          </label>
          <select
            id="transaction-type"
            value={type}
            onChange={(event) => setType(event.target.value)}
            className="h-11 w-full rounded-md border border-line px-3 text-sm"
          >
            <option value="all">All types</option>
            <option value="credit">Credit</option>
            <option value="debit">Debit</option>
          </select>
        </div>
        <div>
          <label htmlFor="transaction-category" className="mb-1 block text-sm font-medium">
            Category
          </label>
          <select
            id="transaction-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="h-11 w-full rounded-md border border-line px-3 text-sm"
          >
            <option value="all">All categories</option>
            {TRANSACTION_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? <LoadingState label="Loading transactions" /> : null}
      {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
      {!loading && !error ? (
        <TransactionsTable transactions={filtered} accounts={accounts} caption="Account ledger" />
      ) : null}

      {audit ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Double-entry journal</h2>
          <div className="overflow-x-auto rounded-lg border border-line bg-white">
            <table className="min-w-full text-left text-sm">
              <caption className="sr-only">Journal entries</caption>
              <thead className="border-b border-line bg-background text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Entry
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Memo
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Debit
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Credit
                  </th>
                </tr>
              </thead>
              <tbody>
                {audit.entries.map((entry) => {
                  const debit = entry.lines
                    .filter((line) => line.side === "debit")
                    .reduce((sum, line) => sum + line.amountCents, 0);
                  const credit = entry.lines
                    .filter((line) => line.side === "credit")
                    .reduce((sum, line) => sum + line.amountCents, 0);
                  const open = expanded === entry.id;
                  return (
                    <Fragment key={entry.id}>
                      <tr className="border-b border-line">
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            className="font-medium text-accent hover:underline"
                            aria-expanded={open}
                            onClick={() => setExpanded(open ? null : entry.id)}
                          >
                            {entry.id}
                          </button>
                        </td>
                        <td className="px-4 py-3">{entry.memo}</td>
                        <td className="money px-4 py-3 text-right">{formatUsd(debit)}</td>
                        <td className="money px-4 py-3 text-right">{formatUsd(credit)}</td>
                      </tr>
                      {open ? (
                        <tr className="border-b border-line bg-background">
                          <td colSpan={4} className="px-4 py-3">
                            <ul className="space-y-1">
                              {entry.lines.map((line, index) => (
                                <li key={`${entry.id}-${index}`} className="flex justify-between gap-4 text-sm">
                                  <span>
                                    {line.side === "debit" ? "Debit" : "Credit"} · {line.accountName}
                                  </span>
                                  <span className="money">{formatUsd(line.amountCents)}</span>
                                </li>
                              ))}
                            </ul>
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}
