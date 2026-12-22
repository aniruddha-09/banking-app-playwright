"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ErrorBanner } from "@/components/ErrorBanner";
import { LoadingState } from "@/components/LoadingState";
import { TransactionsTable } from "@/components/TransactionsTable";
import { api, ApiError } from "@/lib/client-api";
import { TRANSACTION_CATEGORIES } from "@/lib/constants";
import { downloadCsv, transactionsToCsv } from "@/lib/csv";
import type { Account, Transaction } from "@/lib/types";

export default function TransactionsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [accountsRes, transactionsRes] = await Promise.all([
        api<{ accounts: Account[] }>("/api/accounts"),
        api<{ transactions: Transaction[] }>("/api/transactions"),
      ]);
      setAccounts(accountsRes.accounts);
      setTransactions(transactionsRes.transactions);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load transactions.");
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
          <h1 className="text-2xl font-semibold">Transactions</h1>
          <p className="text-sm text-muted">Search, filter, and export the account ledger.</p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={filtered.length === 0}
          className="inline-flex h-10 items-center justify-center rounded-lg border border-line bg-white px-4 text-sm font-medium hover:bg-background disabled:opacity-60"
        >
          Export CSV
        </button>
      </div>

      <div className="grid gap-3 rounded-2xl border border-line bg-white p-4 md:grid-cols-3">
        <div>
          <label htmlFor="search-transactions" className="mb-1 block text-sm font-medium">
            Search transactions
          </label>
          <input
            id="search-transactions"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Merchant or memo"
            className="h-11 w-full rounded-lg border border-line px-3 text-sm"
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
            className="h-11 w-full rounded-lg border border-line px-3 text-sm"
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
            className="h-11 w-full rounded-lg border border-line px-3 text-sm"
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
    </div>
  );
}
