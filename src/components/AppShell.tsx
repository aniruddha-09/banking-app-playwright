"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client-api";
import type { SessionUser } from "@/lib/types";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/transfers", label: "Transfers" },
  { href: "/transactions", label: "Transactions" },
  { href: "/cards", label: "Cards" },
] as const;

export function AppShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    try {
      await api("/api/auth/logout", { method: "POST" });
      window.location.assign("/login");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[240px_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
      <aside className="bg-navy text-white lg:min-h-screen">
        <div className="flex items-center justify-between px-5 py-4 lg:block lg:px-6 lg:py-8">
          <Link href="/dashboard" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-sm">BA</span>
            Banking App
          </Link>
          <button
            type="button"
            className="rounded-md px-2 py-1 text-sm ring-1 ring-white/20 lg:hidden"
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
          className={`${open ? "block" : "hidden"} px-3 pb-4 lg:block lg:px-4`}
        >
          <ul className="space-y-1">
            {NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`block rounded-lg px-3 py-2 text-sm ${
                      active ? "bg-white/10 font-medium text-white" : "text-white/75 hover:bg-white/5 hover:text-white"
                    }`}
                    onClick={() => setOpen(false)}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-6 border-t border-white/10 px-3 pt-4">
            <p className="text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-white/60">{user.email}</p>
            <button
              type="button"
              onClick={logout}
              disabled={loggingOut}
              className="mt-3 text-sm text-white/80 underline-offset-4 hover:text-white hover:underline disabled:opacity-60"
            >
              {loggingOut ? "Signing out…" : "Log out"}
            </button>
          </div>
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="border-b border-line bg-white px-4 py-4 sm:px-8">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Demo workspace</p>
          <p className="text-sm text-muted">Hermetic sample data for recruiter walkthroughs and automated tests.</p>
        </header>
        <main id="main" className="px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
