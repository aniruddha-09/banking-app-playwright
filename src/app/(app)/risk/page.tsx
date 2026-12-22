"use client";

import { useCallback, useEffect, useState } from "react";
import { ErrorBanner } from "@/components/ErrorBanner";
import { LoadingState } from "@/components/LoadingState";
import { StatusPill } from "@/components/StatusPill";
import { api, ApiError } from "@/lib/client-api";
import { formatUsd } from "@/lib/money";
import type { Account, Transfer } from "@/lib/types";

export default function RiskQueuePage() {
  const [items, setItems] = useState<Transfer[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [queue, accountRes] = await Promise.all([
        api<{ items: Transfer[] }>("/api/risk-queue"),
        api<{ accounts: Account[] }>("/api/accounts"),
      ]);
      setItems(queue.items);
      setAccounts(accountRes.accounts);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load the risk queue.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function decide(id: string, action: "approve" | "reject") {
    setBusyId(id);
    setActionError(null);
    try {
      await api(`/api/risk-queue/${id}/${action}`, { method: "POST" });
      await load();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Unable to update the risk item.");
    } finally {
      setBusyId(null);
    }
  }

  const accountName = new Map(accounts.map((account) => [account.id, account.name]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Risk Queue</h1>
        <p className="text-sm text-muted">Review high-value and velocity-flagged transfers before they settle.</p>
      </div>

      {loading ? <LoadingState label="Loading risk queue" /> : null}
      {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
      {actionError ? <ErrorBanner message={actionError} /> : null}

      {!loading && !error && items.length === 0 ? (
        <p className="rounded-lg border border-line bg-white px-4 py-8 text-center text-sm text-muted">
          No transfers are waiting for review.
        </p>
      ) : null}

      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id} className="rounded-lg border border-line bg-white p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">
                    {item.recipientName ?? accountName.get(item.toAccountId ?? "") ?? "Internal transfer"}
                  </p>
                  <StatusPill label="Pending Review" />
                  <span className="money inline-flex rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium">
                    Risk {item.riskScore}
                  </span>
                </div>
                <p className="money mt-2 text-2xl font-semibold">{formatUsd(item.amountCents)}</p>
                <p className="mt-1 text-sm text-muted">
                  From {accountName.get(item.fromAccountId) ?? item.fromAccountId}
                  {item.memo ? ` · ${item.memo}` : ""}
                </p>
                <div className="mt-3 space-y-1 text-sm text-muted">
                  {item.triggeredRules.map((rule) => (
                    <p key={rule}>{rule}</p>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void decide(item.id, "approve")}
                  className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-60"
                >
                  Approve
                </button>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void decide(item.id, "reject")}
                  className="inline-flex h-10 items-center rounded-md border border-line px-4 text-sm font-medium hover:bg-background disabled:opacity-60"
                >
                  Reject
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
