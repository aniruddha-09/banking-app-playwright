# Banking App & Playwright E2E Suite

A recruiter-ready portfolio project that pairs a **Fintech Banking App** with a production-style **Playwright** UI and API test framework. The app is a Next.js App Router dashboard for demo checking and savings accounts; the suite covers authentication, transfers, the ledger, cards, network faults, and Zod API contracts.

## Architecture

```mermaid
flowchart LR
  Recruiter[Browser / Recruiter] --> UI[Next.js App Router UI]
  Playwright[Playwright API + E2E] --> UI
  Playwright --> API[Route Handlers]
  UI --> API
  API --> Auth[Signed session cookie]
  API --> Store[Hermetic in-memory store]
  Store --> Seed[Seeded accounts, cards, ledger]
  Tests[POST /api/test/reset] --> Store
```

The Next.js server owns both the UI and the JSON API. Automated tests reset the in-memory store before each case so balances, freezes, and ledger rows stay deterministic. Sessions are HMAC-signed cookies, so a store reset does not invalidate Playwright `storageState`.

## Product features

- Demo login with seeded credentials shown on the sign-in screen, cookie sessions, logout, and protected routes
- Dashboard with checking and savings balances, recent activity, and monthly inflow / outflow
- Transfers between accounts or to a recipient, with amount validation, insufficient-funds `422` responses, and `Idempotency-Key` replay protection
- Searchable, filterable transactions ledger with client-side CSV export
- Virtual debit card with masked last4, freeze / unfreeze, and monthly spending-limit validation
- Inline error banners and retry actions for `500` and network failures

Demo credentials:

- Email: `alex.chen@demo.bank`
- Password: `DemoPass123!`

## Test automation architecture

| Layer | What it proves |
| --- | --- |
| Page Object Model (`tests/pages`) | User-facing locators (`getByRole`, `getByLabel`, `getByText`) with a few `data-testid` hooks for balances and card status |
| Auth setup (`tests/auth.setup.ts`) | Signs in once and reuses `storageState` through Playwright project dependencies |
| E2E specs (`tests/e2e`) | Login, route guards, transfers, ledger search/filter/CSV, card freeze persistence, and limit validation |
| Network interception | `page.route()` injects HTTP 500s and slow responses, then asserts the error banner, loading state, and retry recovery |
| API specs (`tests/api`) | 401 guards, transfer accounting invariants, overdraft `422`, and idempotent replay |
| Zod contracts (`tests/contracts/schemas.ts`) | Response shapes for session, accounts, transactions, stats, cards, and transfers |

Playwright starts the Next.js app through `webServer`. Failures keep traces on first retry, screenshots, and video.

## Quick start

```bash
npm ci
npx playwright install --with-deps chromium
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with the demo credentials above.

`POST /api/test/reset` restores seed data outside production. Playwright sets `ENABLE_TEST_RESET=true` so the same endpoint works against a production `next start` process in CI.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js app locally |
| `npm run lint` | ESLint and `tsc --noEmit` |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm test` | Run the full Playwright API + E2E suite |
| `npm run test:api` | API and contract specs only |
| `npm run test:e2e` | Browser specs only |
| `npm run test:report` | Open the last HTML report |

## Suggested GitHub topics

`playwright` `nextjs` `typescript` `fintech` `test-automation` `sdet` `e2e-testing` `page-object-model` `api-testing` `banking`

## License

MIT © 2026 Aniruddha Yadav
