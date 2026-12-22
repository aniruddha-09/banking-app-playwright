"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { ErrorBanner } from "@/components/ErrorBanner";
import { LoadingState } from "@/components/LoadingState";
import { StatusPill } from "@/components/StatusPill";
import { api, ApiError } from "@/lib/client-api";
import { CARD_LIMIT_MAX_CENTS, CARD_LIMIT_MIN_CENTS } from "@/lib/constants";
import { formatUsd, parseAmountToCents } from "@/lib/money";
import type { Card } from "@/lib/types";

export default function CardsPage() {
  const [card, setCard] = useState<Card | null>(null);
  const [limit, setLimit] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api<{ cards: Card[] }>("/api/cards");
      const nextCard = response.cards[0] ?? null;
      setCard(nextCard);
      if (nextCard) {
        setLimit((nextCard.monthlyLimitCents / 100).toFixed(2));
      }
    } catch (err) {
      setCard(null);
      setError(err instanceof ApiError ? err.message : "Unable to load cards.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleFreeze() {
    if (!card) {
      return;
    }
    setSaving(true);
    setFormError(null);
    setSuccess(null);
    try {
      const response = await api<{ card: Card }>(`/api/cards/${card.id}`, {
        method: "PATCH",
        body: JSON.stringify({ frozen: !card.frozen }),
      });
      setCard(response.card);
      setSuccess(response.card.frozen ? "Card frozen." : "Card unfrozen.");
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Unable to update the card.");
    } finally {
      setSaving(false);
    }
  }

  async function onLimitSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!card) {
      return;
    }
    setFormError(null);
    setSuccess(null);

    const monthlyLimitCents = parseAmountToCents(limit);
    if (monthlyLimitCents === null) {
      setFormError("Enter a spending limit greater than $0.00 with up to two decimal places.");
      return;
    }
    if (monthlyLimitCents < CARD_LIMIT_MIN_CENTS || monthlyLimitCents > CARD_LIMIT_MAX_CENTS) {
      setFormError("Spending limit must be between $100.00 and $25,000.00.");
      return;
    }
    if (monthlyLimitCents < card.spentThisMonthCents) {
      setFormError("Spending limit cannot be lower than this month's spend.");
      return;
    }

    setSaving(true);
    try {
      const response = await api<{ card: Card }>(`/api/cards/${card.id}`, {
        method: "PATCH",
        body: JSON.stringify({ monthlyLimitCents }),
      });
      setCard(response.card);
      setLimit((response.card.monthlyLimitCents / 100).toFixed(2));
      setSuccess("Spending limit updated.");
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Unable to update the spending limit.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Cards</h1>
        <p className="text-sm text-muted">Freeze the virtual debit card and manage the monthly spending limit.</p>
      </div>

      {loading ? <LoadingState label="Loading cards" /> : null}
      {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

      {card ? (
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <article className="rounded-lg bg-zinc-950 p-6 text-white">
            <p className="text-sm text-zinc-300">Virtual debit</p>
            <p className="mt-8 font-mono text-xl tracking-[0.2em]">•••• •••• •••• {card.last4}</p>
            <div className="mt-8 flex items-end justify-between text-sm">
              <div>
                <p className="text-zinc-400">Cardholder</p>
                <p>{card.holderName}</p>
              </div>
              <div>
                <p className="text-zinc-400">Expires</p>
                <p>{card.expiry}</p>
              </div>
              <p className="font-semibold">{card.brand}</p>
            </div>
          </article>

          <div className="space-y-4 rounded-lg border border-line bg-white p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-muted">Card status</p>
                <div className="mt-1 flex items-center gap-2">
                  <p className="text-lg font-semibold" data-testid="card-status">
                    {card.frozen ? "Frozen" : "Active"}
                  </p>
                  <StatusPill label={card.frozen ? "Frozen" : "Active"} />
                </div>
              </div>
              <button
                type="button"
                onClick={() => void toggleFreeze()}
                disabled={saving}
                className="inline-flex h-10 items-center justify-center rounded-md border border-line px-4 text-sm font-medium hover:bg-background disabled:opacity-60"
              >
                {card.frozen ? "Unfreeze card" : "Freeze card"}
              </button>
            </div>

            <dl className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-md bg-background px-4 py-3">
                <dt className="text-sm text-muted">Spent this month</dt>
                <dd className="money mt-1 font-medium">{formatUsd(card.spentThisMonthCents)}</dd>
              </div>
              <div className="rounded-md bg-background px-4 py-3">
                <dt className="text-sm text-muted">Current limit</dt>
                <dd className="money mt-1 font-medium">{formatUsd(card.monthlyLimitCents)}</dd>
              </div>
            </dl>

            <form onSubmit={onLimitSubmit} className="space-y-3">
              <div>
                <label htmlFor="spending-limit" className="mb-1 block text-sm font-medium">
                  Monthly spending limit
                </label>
                <input
                  id="spending-limit"
                  inputMode="decimal"
                  value={limit}
                  onChange={(event) => setLimit(event.target.value)}
                  className="money h-11 w-full rounded-md border border-line px-3 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 items-center justify-center rounded-md bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-60"
              >
                Update limit
              </button>
            </form>

            {formError ? (
              <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-danger">
                {formError}
              </p>
            ) : null}
            {success ? (
              <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-credit">
                {success}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
