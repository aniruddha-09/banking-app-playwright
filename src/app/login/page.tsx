"use client";

import { FormEvent, useState } from "react";
import { ApiError, api } from "@/lib/client-api";
import { APP_NAME, DEMO_USER } from "@/lib/constants";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      const next = new URLSearchParams(window.location.search).get("next") || "/dashboard";
      window.location.assign(next.startsWith("/") ? next : "/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to sign in. Please retry.");
      setSubmitting(false);
    }
  }

  function fillDemoCredentials() {
    setEmail(DEMO_USER.email);
    setPassword(DEMO_USER.password);
    setError(null);
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden border-r border-line bg-white px-12 py-16 lg:flex lg:flex-col lg:justify-between">
        <div>
          <p className="text-sm font-medium tracking-[0.18em] text-muted">{APP_NAME.toUpperCase()}</p>
          <h1 className="mt-6 max-w-md text-4xl font-semibold leading-tight tracking-tight">
            Operating accounts, transfers, and controls in one workspace.
          </h1>
          <p className="mt-4 max-w-md text-muted">
            Review balances, settle transfers against a double-entry ledger, and hold high-risk payments for review.
          </p>
        </div>
        <p className="text-sm text-muted">Demo environment · sample funds only</p>
      </section>
      <section className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-lg border border-line bg-white p-8">
          <p className="text-sm font-medium text-accent lg:hidden">{APP_NAME}</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">Sign in</h2>
          <p className="mt-2 text-sm text-muted">Use the seeded demo account to open the workspace.</p>

          <div className="mt-6 rounded-md bg-background px-4 py-3 text-sm">
            <p className="font-medium">Demo credentials</p>
            <p className="mt-1 text-muted">
              Email: <span className="font-mono text-foreground">{DEMO_USER.email}</span>
            </p>
            <p className="text-muted">
              Password: <span className="font-mono text-foreground">{DEMO_USER.password}</span>
            </p>
            <button
              type="button"
              onClick={fillDemoCredentials}
              className="mt-3 text-sm font-medium text-accent hover:underline"
            >
              Use demo credentials
            </button>
          </div>

          <form className="mt-6 space-y-4" onSubmit={onSubmit}>
            <div>
              <label htmlFor="email" className="mb-1 block text-sm font-medium">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                className="h-11 w-full rounded-md border border-line px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-1 block text-sm font-medium">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                className="h-11 w-full rounded-md border border-line px-3 text-sm"
              />
            </div>
            {error ? (
              <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-danger">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 w-full items-center justify-center rounded-md bg-accent text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-60"
            >
              {submitting ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
