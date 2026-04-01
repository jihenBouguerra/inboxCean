# InboxClean 🧹

**Clean your Gmail inbox in minutes.** Sign in with Google, scan your emails, and bulk-delete, archive, or unsubscribe from unwanted senders — all from one dashboard. Self-hosted, privacy-first, runs with a single Docker command.

> No email content is ever stored. Only metadata (sender, subject, date) is saved locally in a SQLite file on your machine.

---

## Features

- **Sign in with Google** — OAuth 2.0, no passwords, tokens encrypted with AES-256-GCM
- **Scan your inbox** — fetches metadata in batches; progress bar updates live
- **Sender table** — sortable/filterable, unread count, subscription badge
- **Bulk delete / archive / mark as read** — one click for many senders at once
- **Unsubscribe All** — server-side HTTP calls per sender, no browser tabs needed
- **Sender email drawer** — click any sender to see all their emails with pagination
- **Live stats bar** — Total inbox, Unread, Scanned, Senders, Subscriptions
- **Batch scanning** — scan 5,000 emails per batch, continue deeper any time

---

## Stack

React · Vite · TypeScript · Tailwind · Node.js · Express · SQLite · Docker · Google OAuth 2.0

---

## Setup

### 1. Google Cloud (one-time)

1. Go to [console.cloud.google.com](https://console.cloud.google.com/) → create a project
2. Enable **Gmail API** and **People API**
3. **OAuth consent screen** → External → add scopes: `openid`, `email`, `profile`, `gmail.modify`
4. Add your Gmail address as a **Test user** (required while app is in Testing mode)
5. **Credentials → Create OAuth 2.0 Client ID** → Web application
   - Redirect URI: `http://localhost:3001/auth/callback`
   - Copy the **Client ID** and **Client Secret**

### 2. Clone & configure

```bash
git clone https://github.com/your-username/InboxClean.git
cd InboxClean
cp .env.example .env
```

Edit `.env` — only 4 values need changing:

```env
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-your_secret
SESSION_SECRET=             # generate: openssl rand -hex 32
TOKEN_ENCRYPTION_KEY=       # generate: openssl rand -hex 32
```

Everything else can stay as-is for local development.

### 3. Run

```bash
docker-compose up --build
```

| URL | What |
|---|---|
| http://localhost:3000 | App |
| http://localhost:3001/health | API health check |

```bash
docker-compose down   # stop
```

---

## Privacy

All data stays on your machine. The SQLite database is written to `./db/` (git-ignored). No email body content is ever stored — only sender, subject, and date.

---

## License

MIT

