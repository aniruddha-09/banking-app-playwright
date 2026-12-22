"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ChaosPanel } from "@/components/ChaosPanel";
import { api } from "@/lib/client-api";
import { APP_NAME } from "@/lib/constants";
import { formatUsd } from "@/lib/money";
import type { Account, SessionUser } from "@/lib/types";

const NAV = [
  { href: "/dashboard", label: "Overview" },
  { href: "/transfers", label: "Transfers" },
  { href: "/transactions", label: "Ledger & Audit" },
  { href: "/risk", label: "Risk Queue" },
  { href: "/cards", label: "Cards" },
] as const;

export function AppShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [pendingCount, setPendingCount] = useState(0);

  const refreshChrome = useCallback(async () => {
    try {
      const [accountsRes, riskRes] = await Promise.all([
        api<{ accounts: Account[] }>("/api/accounts"),
        api<{ pendingCount: number }>("/api/risk-queue"),
      ]);
      setAccounts(accountsRes.accounts);
      setPendingCount(riskRes.pendingCount);
    } catch {
      // Keep the shell usable even if summary data fails to load.
    }
  }, []);

  useEffect(() => {
    void refreshChrome();
  }, [refreshChrome, pathname]);

  async function logout() {
    setLoggingOut(true);
    try {
      await api("/api/auth/logout", { method: "POST" });
      window.location.assign("/login");
    } finally {
      setLoggingOut(false);
    }
  }

  const checking = accounts.find((account) => account.type === "checking");

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[240px_1fr]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <aside className="border-b border-line bg-white lg:fixed lg:inset-y-0 lg:w-[240px] lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-4 py-4 lg:block lg:px-5 lg:py-6">
          <Link href="/dashboard" className="flex items-center gap-2 text-sm font-semibold tracking-tight">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-accent text-xs text-white">
              FB
            </span>
            {APP_NAME}
          </Link>
          <button
            type="button"
            className="rounded-md px-2 py-1 text-sm ring-1 ring-line lg:hidden"
            aria-expanded={open}
            aria-controls="primary-navigation"
            onClick={() => setOpen((value) => !value)}
          >
            Menu
          </button>
        </div>
        <nav
          id="primary-navigation"
          aria-label="Primary"
          className={`${open ? "block" : "hidden"} px-3 pb-4 lg:block lg:px-3`}
        >
          <ul className="space-y-1">
            {NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center justify-between rounded-md px-3 py-2 text-sm ${
                      active ? "bg-zinc-100 font-medium text-foreground" : "text-muted hover:bg-background hover:text-foreground"
                    }`}
                    onClick={() => setOpen(false)}
                  >
                    <span>{item.label}</span>
                    {item.href === "/risk" && pendingCount > 0 ? (
                      <span className="money inline-flex min-w-5 items-center justify-center rounded-full bg-amber-100 px-1.5 text-xs font-medium text-warning">
                        {pendingCount}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-6 border-t border-line px-3 pt-4">
            <p className="text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
        </nav>
      </aside>
      <div className="min-w-0 lg:col-start-2">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-white/95 px-4 py-3 backdrop-blur sm:px-8">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted">Active account</p>
            <p className="text-sm font-medium">
              {checking ? (
                <>
                  {checking.name}{" "}
                  <span className="money text-muted">{formatUsd(checking.balanceCents)}</span>
                </>
              ) : (
                "Everyday Checking"
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ChaosPanel />
            <button
              type="button"
              onClick={logout}
              disabled={loggingOut}
              className="inline-flex h-8 items-center rounded-md px-3 text-sm font-medium text-muted ring-1 ring-line hover:bg-background hover:text-foreground disabled:opacity-60"
            >
              {loggingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </header>
        <main id="main" className="px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
