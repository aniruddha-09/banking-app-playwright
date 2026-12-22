# Fintech Banking App

Institutional banking workspace with a double-entry ledger, deterministic risk review, chaos injection, and a Playwright API/E2E suite.

[Live Demo](https://banking-app-playwright.vercel.app) · [Live Playwright Test Report](https://aniruddha-09.github.io/banking-app-playwright/)

## Architecture

```mermaid
flowchart LR
  Browser[Browser] --> UI[Next.js App Router UI]
  Playwright[Playwright API + E2E] --> UI
  Playwright --> API[Route Handlers]
  UI --> API
  API --> Auth[Signed session cookie]
  API --> Risk[Risk engine]
  API --> Lock[Per-account locks]
  Lock --> Ledger[Immutable double-entry ledger]
  Ledger --> Store[Hermetic in-memory store]
  Tests[POST /api/test/reset] --> Store
```

The Next.js server owns the UI and JSON API. Settled transfers write balanced journal entries instead of mutating balances in isolation. `GET /api/ledger/audit` reports total debits, total credits, drift, and recent entries. Per-account locks serialize `POST /api/transfers` so concurrent requests cannot double-spend. Sessions are HMAC-signed cookies, so `POST /api/test/reset` does not invalidate Playwright `storageState`.

## Features

- Demo login with seeded credentials, cookie sessions, logout, and protected routes
- Overview with checking and savings balances, recent activity, and monthly inflow / outflow
- Transfers with amount validation, insufficient-funds `422` responses, and `Idempotency-Key` replay protection
- Ledger & Audit view with a live `BALANCED · $0.00 drift` invariant, debit/credit totals, expandable journal rows, search, filters, and CSV export
- Risk engine that auto-approves ordinary transfers, holds amounts `>= $2,500` or velocity bursts for review, and blocks sanctioned recipients or frozen sources
- Risk Queue with approve/reject actions that settle or release held transfers
- Chaos Simulator for API latency, forced transfer `500`s, and a live idempotent retry check
- Virtual debit card with freeze / unfreeze and monthly spending-limit validation

Demo credentials:

- Email: `alex.chen@demo.bank`
- Password: `DemoPass123!`

## Ledger, risk, and chaos

Every settled transfer creates an immutable journal entry whose debit and credit lines sum to the same amount. Internal transfers debit the source and credit the destination. External transfers credit an external clearing account. Customer balances are derived from those lines.

`POST /api/transfers` evaluates `src/lib/risk-engine.ts` before settlement:

- **Approve** settles immediately and returns `201`
- **Review** stores a `pending_review` transfer, leaves balances unchanged, and returns `202`
- **Block** returns `403` with the triggered rules and does not mutate the ledger

Held items appear on `GET /api/risk-queue` and can be settled or released with `POST /api/risk-queue/:id/approve` and `POST /api/risk-queue/:id/reject`.

Chaos headers are optional and clamped server-side: `x-chaos-latency-ms` (max 3000) and `x-chaos-force-status` (`500` or `503`). The UI simulator stores those choices in browser state so a visitor can exercise the same paths as the automated tests.

## Test strategy

| Layer | What it proves |
| --- | --- |
| Page Object Model (`tests/pages`) | User-facing locators with a few `data-testid` hooks for balances, card status, and the ledger invariant |
| Auth setup (`tests/auth.setup.ts`) | Signs in once and reuses `storageState` through Playwright project dependencies |
| E2E specs (`tests/e2e`) | Login, transfers, ledger search/filter/CSV, risk approve/reject, chaos recovery, cards, and WCAG 2.1 AA audits |
| API specs (`tests/api`) | Auth guards, transfer accounting, idempotent replay, risk decisions, chaos headers, and ledger audit contracts |
| Concurrency (`tests/api/concurrency.spec.ts`) | 32 parallel transfers against one balance: no negative funds, exact success count, balanced ledger |
| Performance (`tests/api/performance.spec.ts`) | Mixed read/transfer burst with p95 latency inside the CI budget and a 0% unexpected 5xx rate |
| Accessibility (`tests/e2e/accessibility.spec.ts`) | `@axe-core/playwright` scans of Login, Overview, Transfers, Ledger & Audit, Risk Queue, and Cards |
| Zod contracts (`tests/contracts/schemas.ts`) | Response shapes for session, accounts, ledger audit, risk queue, cards, and transfers |

Playwright starts the Next.js app through `webServer`. Failures keep traces on first retry, screenshots, and video. CI publishes the HTML report to GitHub Pages on every push to `main`.

## Quick start

```bash
npm ci
npx playwright install --with-deps chromium
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with the demo credentials above.

```bash
npm test
```

`POST /api/test/reset` restores seed data outside production. Playwright sets `ENABLE_TEST_RESET=true` so the same endpoint works against a production `next start` process in CI.
