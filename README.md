# InboxClean

A Dockerized Gmail inbox cleaner that connects to your Gmail account via OAuth 2.0, scans email metadata, groups messages by sender, detects newsletter/subscription senders, and lets you bulk-clean your inbox — delete, archive, mark as read, or unsubscribe — all from a single dashboard.

---

## Features

| Feature | Description |
|---|---|
| **Google OAuth 2.0** | Secure login — no passwords stored. Tokens encrypted server-side with AES-256-GCM. |
| **Inbox scanning** | Fetches email metadata (subject, sender, date, labels) in batches of 1,000. No email body content is stored. |
| **Sender grouping** | Groups all scanned emails by sender with total count, unread count, and subscription detection. |
| **Unread highlighting** | Senders with unread emails are highlighted in blue with bold names and an unread badge. |
| **Bulk actions** | Select multiple senders and delete (trash) / archive / mark as read in one click. |
| **Unsubscribe** | Detects `List-Unsubscribe` headers. Opens the unsubscribe page in a new browser tab. |
| **Sender email drawer** | Click the eye icon on any sender row to view all their emails (subject + date) in a slide-out panel with pagination. |
| **Scan pagination** | After an initial scan, click "Scan next 1,000 emails" to continue scanning deeper into your inbox. |
| **Stats bar** | Dashboard header shows live stats: Total Inbox, Unread, Scanned, Senders, and Subscriptions. |
| **Pre-flight check** | PowerShell script (`check-env.ps1`) validates Docker, env vars, ports, and credentials before launch. |
| **Startup validation** | Backend validates all required env vars (via Zod) on container startup — exits immediately with a clear error if anything is missing. |

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, React Router, React Query, Zustand, Radix UI, Lucide icons |
| **Backend** | Node.js, Express, TypeScript, googleapis, Zod, Pino logger |
| **Database** | SQLite (via better-sqlite3) — file-based, no separate DB server needed |
| **Auth** | Google OAuth 2.0 with `gmail.modify` scope, HttpOnly session cookies, server-side encrypted token storage |
| **Infrastructure** | Docker Compose (2 containers: backend + frontend), hot-reload in dev via volume mounts |

---

## Prerequisites

- **[Docker Desktop](https://www.docker.com/products/docker-desktop/)** installed and running
- A **Google Cloud project** with Gmail API enabled (setup instructions below)
- **PowerShell 5.1+** (Windows) — for the optional pre-flight check script

---

## 1. Google Cloud Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project (or select an existing one)
3. **Enable APIs** — search for and enable both:
   - **Gmail API**
   - **People API** (for user profile info)
4. **OAuth Consent Screen** (APIs & Services → OAuth consent screen):
   - User Type: **External**
   - Fill in App name (e.g. `CleanInbox`), support email
   - Add scopes:
     - `openid`
     - `email`
     - `profile`
     - `https://www.googleapis.com/auth/gmail.modify`
   - **Important:** Under **Test users**, add the Gmail address(es) you want to log in with (required while the app is in "Testing" mode)
5. **Credentials** → Create credentials → **OAuth 2.0 Client ID**:
   - Application type: **Web application**
   - Authorized redirect URIs: `http://localhost:3001/auth/callback`
   - Copy the **Client ID** and **Client Secret**

> **Note:** While the app's publishing status is "Testing", only emails added as Test Users can log in. To add test users: Google Cloud Console → **Google Auth Platform** → **Audience** → **Test users** → **+ Add Users**.

---

## 2. Local Setup

```bash
# Clone and enter the repo
git clone <repo-url>
cd InboxClean

# Copy environment file
cp .env.example .env
```

Edit `.env` and fill in all values:

```bash
# Google OAuth (from step 1.5 above)
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-your_client_secret

# Backend URLs
GOOGLE_CALLBACK_URL=http://localhost:3001/auth/callback
FRONTEND_URL=http://localhost:3000

# Security — generate each with: openssl rand -hex 32
SESSION_SECRET=<paste 64-char hex string>
TOKEN_ENCRYPTION_KEY=<paste 64-char hex string>

# Database (used inside the container)
DATABASE_PATH=/app/db/inboxclean.db

# Server
PORT=3001
NODE_ENV=development

# Frontend (Vite prefix required)
VITE_API_URL=http://localhost:3001
```

### Environment Variables Reference

| Variable | Required | Format | Description |
|---|---|---|---|
| `GOOGLE_CLIENT_ID` | Yes | `*.apps.googleusercontent.com` | OAuth 2.0 client ID from Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | Yes | `GOCSPX-*` | OAuth 2.0 client secret |
| `GOOGLE_CALLBACK_URL` | Yes | URL | Must match the redirect URI in Google Cloud (`http://localhost:3001/auth/callback`) |
| `FRONTEND_URL` | Yes | URL | Frontend origin for CORS (`http://localhost:3000`) |
| `SESSION_SECRET` | Yes | 64-char hex | Signs session cookies. Generate with `openssl rand -hex 32` |
| `TOKEN_ENCRYPTION_KEY` | Yes | 64-char hex | Encrypts OAuth tokens at rest (AES-256-GCM). Generate with `openssl rand -hex 32` |
| `DATABASE_PATH` | Yes | File path | SQLite DB file location inside the container |
| `PORT` | Yes | Number | Backend server port (default `3001`) |
| `NODE_ENV` | No | `development` / `production` | Environment mode |
| `VITE_API_URL` | Yes | URL | Backend URL the frontend calls (`http://localhost:3001`) |

---

## 3. Pre-flight Check (Optional)

Run the included PowerShell script to validate your setup before launching:

```powershell
.\check-env.ps1
```

It checks:
- Docker is installed and the daemon is running
- `docker compose` v2 is available
- `.env` file exists and is not a placeholder copy
- All required env vars are present and correctly formatted
- Ports 3000 and 3001 are free

If all checks pass, it offers to run `docker-compose up --build` for you.

---

## 4. Run with Docker

```bash
docker-compose up --build
```

| Service | URL | Description |
|---|---|---|
| Frontend | http://localhost:3000 | React dashboard |
| Backend API | http://localhost:3001 | Express REST API |
| Health check | http://localhost:3001/health | Backend health endpoint |
| SQLite DB | `./db/inboxclean.db` | Auto-created on first run (host volume) |

To stop:

```bash
docker-compose down
```

To rebuild after code changes:

```bash
docker-compose up --build
```

> **Note:** Source code is volume-mounted, so most changes hot-reload automatically in development. Rebuild is only needed after dependency changes (`package.json`).

---

## 5. Usage

1. Open **http://localhost:3000**
2. Click **Sign in with Google** and authorize the requested permissions
3. On the dashboard, the **stats bar** shows your total inbox count, unread messages, and more
4. Click **Start Scanning** — progress updates live as emails are fetched in batches
5. Once complete, senders appear in a sortable, filterable table:
   - **Blue rows** = senders with unread emails
   - **Orange badge** = detected newsletter/subscription
6. **View emails**: Hover a sender row → click the **eye icon** → a drawer slides in showing all emails from that sender with subject and date, paginated
7. **Bulk actions**: Check multiple senders → use the action bar to **Delete** (moves to trash), **Archive**, or **Mark as read**
8. **Unsubscribe**: Select senders with a subscription badge → click Unsubscribe → the unsubscribe page opens in a new browser tab
9. **Scan more**: If your inbox has more than 1,000 emails, a **"Scan next 1,000 emails"** button appears at the bottom of the table — click to continue scanning

---

## Project Structure

```
InboxClean/
├── docker-compose.yml          # 2-service Docker setup (backend + frontend)
├── check-env.ps1               # Pre-flight validation script (PowerShell)
├── .env.example                # Template for environment variables
├── db/                         # SQLite database (auto-created, git-ignored)
│
├── backend/                    # Node.js + Express API
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts            # Express server entry point
│       ├── config.ts           # Zod-validated environment config
│       ├── db/
│       │   ├── client.ts       # SQLite connection (better-sqlite3)
│       │   └── schema.ts       # Table creation + migrations
│       ├── middleware/
│       │   ├── auth.ts         # Session authentication guard
│       │   ├── errorHandler.ts # Global error handler
│       │   └── rateLimiter.ts  # Express rate limiter
│       ├── routes/
│       │   ├── index.ts        # Route aggregator
│       │   ├── auth.ts         # /auth/* — login, callback, logout, me
│       │   ├── emails.ts       # /emails/* — scan, senders, stats, sender emails
│       │   └── actions.ts      # /actions/* — delete, archive, read, unsubscribe
│       ├── services/
│       │   ├── googleOAuth.ts  # OAuth client, auth URL, token exchange
│       │   ├── gmailApi.ts     # Gmail API: scanInbox, message actions
│       │   ├── scanJob.ts      # Scan orchestration + page token persistence
│       │   ├── bulkActions.ts  # Bulk Gmail operations (batch modify)
│       │   ├── subscriptionDetector.ts  # List-Unsubscribe header detection
│       │   └── tokenStore.ts   # AES-256-GCM token encryption/decryption
│       └── types/
│           ├── express.d.ts    # Express session type augmentation
│           └── gmail.ts        # Email & sender TypeScript interfaces
│
└── frontend/                   # React + Vite SPA
    ├── Dockerfile
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.ts
    └── src/
        ├── App.tsx             # Routes + ProtectedRoute guard
        ├── main.tsx            # React entry point
        ├── index.css           # Tailwind imports
        ├── api/
        │   ├── client.ts       # Axios instance (withCredentials, interceptors)
        │   ├── auth.ts         # Auth API calls (login, logout, me)
        │   ├── emails.ts       # Email API calls (scan, senders, stats, sender emails)
        │   └── actions.ts      # Action API calls (delete, archive, read, unsubscribe)
        ├── components/
        │   ├── auth/
        │   │   └── GoogleLoginButton.tsx
        │   ├── dashboard/
        │   │   └── StatsBar.tsx         # 5-card stats header
        │   ├── layout/
        │   │   ├── AppShell.tsx
        │   │   ├── Sidebar.tsx
        │   │   └── Topbar.tsx
        │   ├── scan/
        │   │   ├── ScanProgressBar.tsx
        │   │   ├── ScanStatusCard.tsx
        │   │   └── StartScanButton.tsx
        │   ├── senders/
        │   │   ├── SenderTable.tsx       # Main table + "Scan more" button
        │   │   ├── SenderRow.tsx         # Row with unread highlighting + eye icon
        │   │   ├── SenderEmailDrawer.tsx # Slide-out email list per sender
        │   │   ├── SenderFilters.tsx
        │   │   ├── BulkActionBar.tsx
        │   │   └── UnsubscribeBadge.tsx
        │   └── ui/                       # Radix-based primitives
        ├── hooks/
        │   ├── useAuth.ts
        │   ├── useScan.ts               # Scan + scanMore mutation
        │   ├── useSenders.ts
        │   ├── useSenderEmails.ts       # Paginated emails for drawer
        │   ├── useStats.ts              # Dashboard stats (auto-refresh 60s)
        │   └── useBulkActions.ts        # Bulk actions + cache invalidation
        ├── pages/
        │   ├── LoginPage.tsx
        │   └── DashboardPage.tsx
        ├── store/
        │   └── selectionStore.ts        # Zustand row selection state
        ├── types/
        │   ├── auth.ts
        │   ├── email.ts
        │   └── actions.ts
        └── lib/
            └── utils.ts                 # cn() Tailwind merge utility
```

---

## API Endpoints

### Auth

| Method | Path | Description |
|---|---|---|
| `GET` | `/auth/login` | Redirects to Google OAuth consent screen |
| `GET` | `/auth/callback` | OAuth callback — exchanges code for tokens, creates session |
| `GET` | `/auth/me` | Returns current user (or 401) |
| `POST` | `/auth/logout` | Destroys session |

### Emails

| Method | Path | Description |
|---|---|---|
| `POST` | `/emails/scan` | Starts a new inbox scan (1,000 emails per batch) |
| `POST` | `/emails/scan/more` | Continues scanning from the last saved page token |
| `GET` | `/emails/scan/status` | Returns current scan progress |
| `GET` | `/emails/senders` | Returns all senders grouped with counts |
| `GET` | `/emails/stats` | Returns inbox stats (total, unread, scanned, senders, subscriptions) |
| `GET` | `/emails/sender/:email` | Returns paginated emails for a specific sender |

### Actions

| Method | Path | Description |
|---|---|---|
| `POST` | `/actions/delete` | Moves selected senders' emails to trash |
| `POST` | `/actions/archive` | Archives selected senders' emails |
| `POST` | `/actions/read` | Marks selected senders' emails as read |
| `POST` | `/actions/unsubscribe` | Returns unsubscribe URL for the selected sender |

---

## Architecture

- **Auth**: Google OAuth 2.0 with `gmail.modify` scope — tokens stored server-side, encrypted with AES-256-GCM
- **Email fetch**: Gmail API `metadata` format only — no email body content is ever stored
- **Rate limiting**: Exponential backoff on 429 responses, 20-message parallel batches
- **Scan pagination**: Gmail `nextPageToken` is persisted in the DB so scanning can resume across sessions
- **Sessions**: HttpOnly cookies backed by SQLite session store
- **Frontend state**: React Query for server state (auto-refresh, cache invalidation), Zustand for row selection
- **Startup validation**: All env vars validated with Zod on backend startup — container exits immediately with clear errors if misconfigured
- **Actions**: Delete uses `batchModify` (moves to trash, recoverable) rather than permanent delete — works with `gmail.modify` scope

---

## Troubleshooting

| Problem | Solution |
|---|---|
| `Access blocked: CleanInbox has not completed the Google verification process` | Add your email as a Test User in Google Cloud Console → Google Auth Platform → Audience → Test users |
| `app crashed - waiting for file changes before starting` | Check `docker-compose logs backend --tail=50` — usually a missing or invalid env var |
| `SESSION_SECRET must be at least 32 characters` | Generate with `openssl rand -hex 32` and paste in `.env` |
| `TOKEN_ENCRYPTION_KEY must be 64 hex chars` | Generate with `openssl rand -hex 32` (produces exactly 64 hex chars) |
| Port 3000 or 3001 already in use | Stop the other process or change the port in `.env` and `docker-compose.yml` |
| Unsubscribe says "No unsubscribe link found" | The sender doesn't include a `List-Unsubscribe` header — unsubscribe manually |
| Stats bar shows 0 after actions | Stats auto-refresh every 60s, or reload the page |

---

## License

MIT
