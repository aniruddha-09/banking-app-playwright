"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { ErrorBanner } from "@/components/ErrorBanner";
import { LoadingState } from "@/components/LoadingState";
import { api, ApiError } from "@/lib/client-api";
import { formatUsd, parseAmountToCents } from "@/lib/money";
import type { Account } from "@/lib/types";

type DestinationMode = "account" | "recipient";

export default function TransfersPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fromAccountId, setFromAccountId] = useState("");
  const [toAccountId, setToAccountId] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [mode, setMode] = useState<DestinationMode>("account");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState("");

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await api<{ accounts: Account[] }>("/api/accounts");
      setAccounts(response.accounts);
      setFromAccountId((current) => current || response.accounts[0]?.id || "");
      setToAccountId((current) => current || response.accounts[1]?.id || "");
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : "Unable to load accounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccounts();
    setIdempotencyKey(crypto.randomUUID());
  }, [loadAccounts]);

  const fromAccount = useMemo(
    () => accounts.find((account) => account.id === fromAccountId),
    [accounts, fromAccountId],
  );

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSuccess(null);

    const amountCents = parseAmountToCents(amount);
    if (amountCents === null) {
      setFormError("Enter an amount greater than $0.00 with up to two decimal places.");
      return;
    }
    if (mode === "account" && (!toAccountId || toAccountId === fromAccountId)) {
      setFormError("Choose a different destination account.");
      return;
    }
    if (mode === "recipient" && recipientName.trim().length < 2) {
      setFormError("Enter a recipient name.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await api<{ accounts: Account[] }>("/api/transfers", {
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
        body: JSON.stringify({
          fromAccountId,
          toAccountId: mode === "account" ? toAccountId : undefined,
          recipientName: mode === "recipient" ? recipientName.trim() : undefined,
          amountCents,
          memo,
        }),
      });
      setAccounts(response.accounts);
      setSuccess(`Transferred ${formatUsd(amountCents)}. Balances and the ledger are up to date.`);
      setAmount("");
      setMemo("");
      setIdempotencyKey(crypto.randomUUID());
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Transfer failed. Please retry.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Transfers</h1>
        <p className="text-sm text-muted">Move money between your accounts or send it to a recipient.</p>
      </div>

      {loading ? <LoadingState label="Loading accounts" /> : null}
      {loadError ? <ErrorBanner message={loadError} onRetry={() => void loadAccounts()} /> : null}

      {accounts.length > 0 ? (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-line bg-white p-6 shadow-sm">
            <div>
              <label htmlFor="from-account" className="mb-1 block text-sm font-medium">
                From account
              </label>
              <select
                id="from-account"
                value={fromAccountId}
                onChange={(event) => setFromAccountId(event.target.value)}
                className="h-11 w-full rounded-lg border border-line px-3 text-sm"
              >
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name} · {formatUsd(account.balanceCents)}
                  </option>
                ))}
              </select>
            </div>

            <fieldset>
              <legend className="mb-2 text-sm font-medium">Destination</legend>
              <div className="flex flex-wrap gap-4 text-sm">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="radio"
                    name="destination"
                    checked={mode === "account"}
                    onChange={() => setMode("account")}
                  />
                  My accounts
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="radio"
                    name="destination"
                    checked={mode === "recipient"}
                    onChange={() => setMode("recipient")}
                  />
                  Someone else
                </label>
              </div>
            </fieldset>

            {mode === "account" ? (
              <div>
                <label htmlFor="to-account" className="mb-1 block text-sm font-medium">
                  To account
                </label>
                <select
                  id="to-account"
                  value={toAccountId}
                  onChange={(event) => setToAccountId(event.target.value)}
                  className="h-11 w-full rounded-lg border border-line px-3 text-sm"
                >
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name} · {formatUsd(account.balanceCents)}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label htmlFor="recipient-name" className="mb-1 block text-sm font-medium">
                  Recipient name
                </label>
                <input
                  id="recipient-name"
                  value={recipientName}
                  onChange={(event) => setRecipientName(event.target.value)}
                  className="h-11 w-full rounded-lg border border-line px-3 text-sm"
                />
              </div>
            )}

            <div>
              <label htmlFor="amount" className="mb-1 block text-sm font-medium">
                Amount
              </label>
              <input
                id="amount"
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0.00"
                className="h-11 w-full rounded-lg border border-line px-3 text-sm"
              />
            </div>

            <div>
              <label htmlFor="memo" className="mb-1 block text-sm font-medium">
                Memo
              </label>
              <input
                id="memo"
                value={memo}
                onChange={(event) => setMemo(event.target.value)}
                className="h-11 w-full rounded-lg border border-line px-3 text-sm"
              />
            </div>

            {formError ? (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">
                {formError}
              </p>
            ) : null}
            {success ? (
              <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-credit">
                {success}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-60"
            >
              {submitting ? "Transferring…" : "Transfer money"}
            </button>
          </form>

          <aside className="space-y-3">
            {accounts.map((account) => (
              <article key={account.id} className="rounded-2xl border border-line bg-white p-5">
                <p className="text-sm text-muted">{account.name}</p>
                <p className="mt-2 text-2xl font-semibold" data-testid={`account-balance-${account.type}`}>
                  {formatUsd(account.balanceCents)}
                </p>
              </article>
            ))}
            {fromAccount ? (
              <p className="text-sm text-muted">
                Available in {fromAccount.name}: {formatUsd(fromAccount.balanceCents)}
              </p>
            ) : null}
          </aside>
        </div>
      ) : null}
    </div>
  );
}
