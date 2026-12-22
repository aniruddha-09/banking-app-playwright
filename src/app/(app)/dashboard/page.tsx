"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ErrorBanner } from "@/components/ErrorBanner";
import { LoadingState } from "@/components/LoadingState";
import { TransactionsTable } from "@/components/TransactionsTable";
import { api, ApiError } from "@/lib/client-api";
import { formatUsd } from "@/lib/money";
import type { Account, Transaction } from "@/lib/types";

type DashboardData = {
  accounts: Account[];
  transactions: Transaction[];
  monthlyInflowCents: number;
  monthlyOutflowCents: number;
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [accountsRes, transactionsRes, statsRes] = await Promise.all([
        api<{ accounts: Account[] }>("/api/accounts"),
        api<{ transactions: Transaction[] }>("/api/transactions?limit=8"),
        api<{ monthlyInflowCents: number; monthlyOutflowCents: number }>("/api/stats"),
      ]);
      setData({
        accounts: accountsRes.accounts,
        transactions: transactionsRes.transactions,
        monthlyInflowCents: statsRes.monthlyInflowCents,
        monthlyOutflowCents: statsRes.monthlyOutflowCents,
      });
    } catch (err) {
      setData(null);
      setError(err instanceof ApiError ? err.message : "Unable to load the dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
          <p className="text-sm text-muted">Balances, cash flow, and the latest settled activity.</p>
        </div>
        <Link href="/transfers" className="text-sm font-medium text-accent hover:underline">
          New transfer
        </Link>
      </div>

      {loading ? <LoadingState label="Loading accounts" /> : null}
      {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

      {data ? (
        <>
          <section aria-label="Account balances" className="grid gap-4 md:grid-cols-2">
            {data.accounts.map((account) => (
              <article key={account.id} className="rounded-lg border border-line bg-white p-5">
                <p className="text-sm text-muted">{account.name}</p>
                <p className="mt-1 text-xs uppercase tracking-wide text-muted">
                  {account.type} · •••• {account.last4}
                </p>
                <p
                  className="money mt-4 text-3xl font-semibold tracking-tight"
                  data-testid={`account-balance-${account.type}`}
                >
                  {formatUsd(account.balanceCents)}
                </p>
              </article>
            ))}
          </section>

          <section aria-label="Monthly cash flow" className="grid gap-4 sm:grid-cols-2">
            <article className="rounded-lg border border-line bg-white p-5">
              <p className="text-sm text-muted">Monthly inflow</p>
              <p className="money mt-2 text-2xl font-semibold text-credit" data-testid="monthly-inflow">
                {formatUsd(data.monthlyInflowCents)}
              </p>
            </article>
            <article className="rounded-lg border border-line bg-white p-5">
              <p className="text-sm text-muted">Monthly outflow</p>
              <p className="money mt-2 text-2xl font-semibold" data-testid="monthly-outflow">
                {formatUsd(data.monthlyOutflowCents)}
              </p>
            </article>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Recent transactions</h2>
              <Link href="/transactions" className="text-sm font-medium text-accent hover:underline">
                View ledger
              </Link>
            </div>
            <TransactionsTable
              transactions={data.transactions}
              accounts={data.accounts}
              caption="Recent transactions"
            />
          </section>
        </>
      ) : null}
    </div>
  );
}
