# InboxClean — Project Summary

_Last updated: April 1, 2026 (rev 4)_

---

## What the App Does

InboxClean is a Dockerized Gmail inbox cleaner. Users log in with Google OAuth 2.0, scan their inbox metadata in configurable batches (up to 5,000 emails per scan), then view emails grouped by sender and bulk-action them (delete, archive, mark as read, unsubscribe) — all from a single React dashboard.

Key features:
- **Scan** — paginated Gmail metadata scan with live progress bar showing accurate count, percentage, and current batch number
- **Sender table** — grouped by sender with email count, unread count, latest date, subscription detection; searchable, sortable, filterable
- **Bulk actions** — delete, archive, mark-as-read, and **Unsubscribe All** (server-side HTTP calls, no popup required) for selected senders
- **Live stats** — total inbox size, unread count, scanned messages, unique senders, subscription count; refreshes immediately after every action and after scan completion
- **Multi-batch scanning** — "Scan More" continues from the last page token; batch progress counter shown in the scan card

---

## Tech Stack

| Layer          | Technology                                                                 |
|----------------|----------------------------------------------------------------------------|
| Frontend       | React 18, Vite, TypeScript, Tailwind CSS, React Router, React Query, Zustand, Radix UI, Lucide, Sonner (toasts) |
| Backend        | Node.js, Express, TypeScript, googleapis, Zod, Pino                        |
| Database       | SQLite via `better-sqlite3` (file-based, no separate DB server)            |
| Auth           | Google OAuth 2.0 (`gmail.modify` scope), HttpOnly session cookies, AES-256-GCM encrypted token storage |
| Infrastructure | Docker Compose — 2 containers (backend + frontend), volume-mounted hot-reload |

---

## What Has Been Built

### Backend (`backend/src/`)

| File / Module              | What It Does                                                                                      |
|----------------------------|---------------------------------------------------------------------------------------------------|
| `config.ts`                | Zod-validated env vars — exits on startup if anything is missing                                 |
| `index.ts`                 | Express app — Helmet, CORS, session (SQLite store), pino-http logger, `/health` endpoint          |
| `db/schema.ts`             | SQLite migrations: `users`, `user_tokens`, `scan_jobs`, `email_metadata`; incremental alter-table migrations for `next_page_token` and `is_read` |
| `db/client.ts`             | Singleton `better-sqlite3` connection                                                             |
| `middleware/auth.ts`       | `requireAuth` middleware — reads `req.session.userId`, attaches `req.currentUser`                 |
| `middleware/rateLimiter.ts`| Two rate limiters: `authRateLimiter` (20 req / 15 min), `actionRateLimiter` (30 req / 1 min)     |
| `middleware/errorHandler.ts`| Global error handler — logs with Pino, returns `500`                                             |
| `services/tokenStore.ts`   | AES-256-GCM encrypt/decrypt for OAuth tokens stored in DB                                        |
| `services/googleOAuth.ts`  | OAuth client creation, authorization URL, code exchange, user info fetch, user/token upsert       |
| `services/gmailApi.ts`     | `scanInbox` — INBOX-scoped message list (`labelIds: ['INBOX']`), batched parallel metadata fetch (batch of 20), exponential backoff on 429/500/503; `totalEstimate` floored to actual collected ID count after page-list loop; `deleteMessages`, `modifyMessages`, `getInboxLabelStats` |
| `services/subscriptionDetector.ts` | Detects subscriptions via `List-Unsubscribe` header and snippet keyword patterns        |
| `services/scanJob.ts`      | `startScanJob` / `continueScanJob` / `runScanJob` — async scan with progress updates, stores results in `email_metadata`; bulk insert via typed `db.transaction((rows: unknown[][]) => ...)` to avoid TS cast errors |
| `services/bulkActions.ts`  | `deleteBySenders`, `archiveBySenders`, `markReadBySenders`, `unsubscribeFromSender`, `unsubscribeAllSenders` — server-side HTTP fetch per URL (5s timeout, `mailto:` skipped, returns per-sender result) |
| `routes/auth.ts`           | `GET /auth/google`, `GET /auth/callback` (CSRF state check), `POST /auth/logout`, `GET /auth/me`  |
| `routes/emails.ts`         | `POST /emails/scan`, `GET /emails/status/:jobId`, `GET /emails/senders`, `GET /emails/sender/:email`, `POST /emails/scan/more`, `GET /emails/stats` (includes `completedBatches`) |
| `routes/actions.ts`        | `POST /actions/delete`, `/archive`, `/read`, `/unsubscribe`, `/unsubscribe-all`                   |

### Frontend (`frontend/src/`)

| File / Module                            | What It Does                                                             |
|------------------------------------------|--------------------------------------------------------------------------|
| `pages/LoginPage.tsx`                    | Google login button, error display from query params                     |
| `pages/DashboardPage.tsx`                | Main view: stats bar, scan card, sender table, re-scan button            |
| `components/layout/AppShell.tsx`         | Root layout wrapper                                                      |
| `components/layout/Sidebar.tsx`          | Side navigation                                                          |
| `components/layout/Topbar.tsx`           | Top bar with title and subtitle                                          |
| `components/dashboard/StatsBar.tsx`      | Live stats: total inbox, unread, scanned, senders, subscriptions         |
| `components/scan/ScanStatusCard.tsx`     | Live scan progress card (polls every 2s while running); shows accurate `"of ~N"` total using Gmail Labels API count; shows `"Batch N of ~M"` batch counter below the progress bar |
| `components/scan/ScanProgressBar.tsx`    | Progress bar — denominator is `Math.max(accurateTotal, job.total_estimate, job.scanned_count)` so percentage and total never regress |
| `components/scan/StartScanButton.tsx`    | CTA button to trigger first scan                                         |
| `components/senders/SenderTable.tsx`     | Full sender table — sort by count/email/date, search, subscription filter, select-all; footer uses `displayTotal = Math.max(scannedCount, totalMessages)` so `"of ~N"` and batch counter never show a total lower than scanned |
| `components/senders/SenderRow.tsx`       | Individual sender row — checkbox, unread badge, subscription badge, eye icon |
| `components/senders/SenderFilters.tsx`   | Search input + subscriptions-only toggle                                 |
| `components/senders/BulkActionBar.tsx`   | Floating action bar — delete (with confirmation dialog) / archive / mark read / **Unsubscribe All (N)** (server-side, shows count of selected unsubscribable senders); per-button spinners |
| `components/senders/SenderEmailDrawer.tsx` | Slide-out panel showing paginated email list for a sender              |
| `components/senders/UnsubscribeBadge.tsx`| Display-only "Subscription" badge (Mail icon + label); unsubscribe action moved to `useBulkActions` |
| `hooks/useAuth.ts`                       | Auth state via React Query                                               |
| `hooks/useScan.ts`                       | Start/continue scan mutations, job status polling; query invalidation via `useEffect` on `isCompleted` |
| `hooks/useSenders.ts`                    | Fetches sender groups with sort/order/filter params                      |
| `hooks/useSenderEmails.ts`               | Paginated email list for a single sender                                 |
| `hooks/useBulkActions.ts`               | Wraps delete/archive/mark-read/unsubscribe/unsubscribe-all mutations; per-action loading flags (`isDeleting`, `isArchiving`, `isMarkingRead`, `isUnsubscribing`, `isUnsubscribingAll`); calls `refetchQueries(['stats'])` after every action for immediate stats refresh; shows `sonner` toasts with per-result summary (X unsubscribed, Y skipped, Z failed) |
| `hooks/useStats.ts`                      | Stats polling (every 60s); bypassed via explicit `refetchQueries` after actions so UI always shows fresh numbers |
| `store/selectionStore.ts`                | Zustand store for selected sender checkboxes                             |
| `api/`                                   | Typed API client functions (`auth.ts`, `emails.ts`, `actions.ts`)        |

### Infrastructure / Tooling

- `docker-compose.yml` — two-service setup (backend + frontend) with shared `db/` volume
- `.env.example` — fully documented env template
- `check-env.ps1` — pre-flight PowerShell script (Docker, env vars, ports, credentials)
- `backend/nodemon.json` — hot-reload config for dev
- Zod env schema validation at startup (backend exits immediately on misconfiguration)

---

## Recent Fixes

1. **`useScan` — `onSettled` deprecated API** ✅ Fixed: Query invalidation for senders/stats now runs inside a `useEffect` watching `isCompleted`. Changed to `refetchQueries` to bypass `staleTime`.

2. **`unsubscribeFromSender` — mailto links** ✅ Fixed: Protocol checked before opening; `mailto:` uses `window.location.href`; `http`/`https` opens sandboxed tab.

3. **`sender/:senderEmail` — URL-unencoded `+` in addresses** ✅ Fixed: `decodeURIComponent` added on the route param.

4. **Scan progress bar shows scanned > total** ✅ Fixed: `gmailApi.ts` floors `totalEstimate` to actual collected ID count after the page-list loop. `ScanProgressBar` uses `Math.max(accurateTotal, total_estimate, scanned_count)` as denominator.

5. **Stats not refreshing after delete/archive/scan** ✅ Fixed: All bulk action mutations and the scan-complete effect now call `refetchQueries(['stats'])` instead of `invalidateQueries`, bypassing the 30s `staleTime`.

6. **`"of ~N"` showed Gmail's unreliable first-page estimate** ✅ Fixed: `ScanStatusCard` passes `stats.totalMessages` (from Gmail Labels API — accurate) as `accurateTotal` prop to `ScanProgressBar`.

7. **Scan ingested all-mail instead of INBOX only** ✅ Fixed: Added `labelIds: ['INBOX']` to the `messages.list` call in `gmailApi.ts`. Scanned count and inbox size stat are now from the same data set.

8. **`SenderTable` footer showed scanned > total** ✅ Fixed: Footer computes `displayTotal = Math.max(scannedCount, totalMessages)` for both the `"of ~N"` label and the `"Batch N of ~M"` counter, guarding against stale DB data between rescans.

9. **TypeScript error in `scanJob.ts` bulk insert** ✅ Fixed: Transaction typed as `(rows: unknown[][]) => void` instead of a bad `Parameters<>` cast that resolved to `unknown[][]` incompatible with `(string | number | null)[]`.

10. **Missing `vite-env.d.ts` in frontend** ✅ Fixed: Created `frontend/src/vite-env.d.ts` with `/// <reference types="vite/client" />` to restore Vite client type declarations used by `import.meta.env`.

---

## Known Issues & Future Improvements

### Bugs / Correctness

1. **`continueScanJob` — stale page token**: If a user re-scans from scratch after a previous run, `continueScanJob` may pick up the old `next_page_token` from the previous run instead of the new job's token, causing duplicate or out-of-order scanning.

2. **`MAX_MESSAGES` cap applied at page-listing stage**: The ID-collection loop stops at `maxMessages` mid-page, so actual scanned count may be slightly below the configured limit depending on Gmail page boundaries.

3. **Unsubscribe All — partial failures expected**: Many subscription services use landing pages or anti-bot measures that reject server-side `fetch` calls. The `"X failed"` toast count may be high. A future improvement would be to fall back to showing a list of URLs for manual clicking when the HTTP unsubscribe fails.

### Security

4. **Session cookie `secure: false` in development**: Controlled by `NODE_ENV === 'production'`. Consider an explicit `COOKIE_SECURE` env var for staging environments on HTTP.

5. **Rate limiter is IP-based (default)**: Behind Docker NAT or a reverse proxy all requests may share one IP. Set `app.set('trust proxy', 1)` and a `keyGenerator` if a proxy is in use.

6. **No CSRF protection on action routes**: Action routes rely on `SameSite: lax`. Acceptable for same-origin but would need explicit CSRF tokens if exposed cross-origin or as a public API.

### UX / Features

7. **Re-scan does not clean up deleted sender metadata**: Old `email_metadata` rows for deleted/archived messages persist across scans. Senders whose messages were actioned still appear in the table until the next full re-scan completes and overwrites them.

13. **No error boundary on the dashboard**: If React Query throws during render, the whole dashboard crashes without a user-friendly fallback.

14. **No empty-state handling for `LoginPage` auth errors**: Query-param errors (`?error=auth_failed`) are displayed but not mapped to human-readable messages.

15. **`SenderEmailDrawer` has no loading skeleton**: While paginated emails are loading, the drawer shows nothing, which feels like a bug.

16. **No dark mode support**: Tailwind config references dark mode classes in places, but no dark mode toggle exists in the UI.

### Infrastructure / Deployment

17. **SQLite is not suitable for multi-user / production scale**: Works well for a single-user local tool, but concurrent writes under Docker can cause locking issues with multiple simultaneous requests. Migrating to PostgreSQL or Turso would be needed for any real multi-user deployment.

18. **No database backup / export mechanism**: If the `db/` Docker volume is lost, all scan history and metadata is gone.

19. **No CI/CD pipeline**: No GitHub Actions or similar pipeline exists for linting, type-checking, or building Docker images on push.

20. **`.env.example` scope comment mismatch**: The file still lists `gmail.readonly` in the comment (step 4) but the actual OAuth scope requested is `gmail.modify`. Should be corrected to avoid confusing new contributors.

---

## What to Fix Next (Priority Order)

| Priority | Item                                                                 |
|----------|----------------------------------------------------------------------|
| High     | `continueScanJob` — stale page token from previous run causes duplicate scanning |
| High     | Unsubscribe All partial failures — add per-sender fallback URL list for failed HTTP unsubscribes |
| Medium   | Set `trust proxy` + custom `keyGenerator` for rate limiter (Docker NAT collapses IPs) |
| Medium   | `SenderEmailDrawer` loading skeleton — drawer shows nothing while paginated emails load |
| Medium   | Re-scan does not purge metadata for actioned messages — stale senders persist until full rescan |
| Low      | Add CSRF tokens on action routes (currently relies on `SameSite: lax`) |
| Low      | `LoginPage` auth error messages — `?error=auth_failed` not mapped to human-readable text |
| Low      | Dark mode toggle — Tailwind dark classes exist but no UI control |
| Low      | CI/CD pipeline — no GitHub Actions for lint, type-check, or Docker image build on push |
| Low      | Fix `.env.example` step 4 comment: says `gmail.readonly`, actual scope is `gmail.modify` |
| Medium   | Add React error boundary on `DashboardPage`                          |
| Low      | Fix `.env.example` scope comment (`gmail.readonly` → `gmail.modify`) |
| Low      | Add loading skeleton to `SenderEmailDrawer`                          |
| Low      | Map auth error codes to human-readable messages on `LoginPage`       |
| Low      | Add CI/CD (lint + type-check + Docker build on push)                 |
| Low      | Add a database backup/export script                                  |
