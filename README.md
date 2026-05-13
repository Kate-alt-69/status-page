# 🐄 BuffCowLand Status Page v2

Real-time status monitoring for BCL services — built with Next.js 15, better-sqlite3, and Tailwind CSS.

## Features

- **Multi-service monitoring** via `config.json`
- **90-check uptime bars** per service with hover tooltips
- **Live auto-refresh** (configurable, default 30s)
- **Announcement banners** — post maintenance/incident notices from the admin dashboard
- **Secret admin dashboard** at `/admin` — password-protected, only you can access it
- **Grouped services** (Core, Media, etc.)

## Quick Start

```bash
# 1. Install deps
npm install   # or bun install

# 2. Copy env file
cp .env.example .env.local
# Edit .env.local and set DASHBOARD_SECRET

# 3. Run dev
npm run dev

# 4. Edit services in config.json to match your stack
```

## config.json

Add or remove services in `config.json`. Each service needs:

| Field | Description |
|---|---|
| `id` | Unique identifier |
| `name` | Display name |
| `url` | URL to ping |
| `description` | Short description |
| `expectedStatus` | Expected HTTP status code (usually 200) |
| `group` | Group label (e.g. "Core", "Media") |
| `timeout` | Request timeout in ms |

## Admin Dashboard

Visit `/admin` — enter your `DASHBOARD_SECRET` to log in.

From there you can:
- See live service status
- **Post announcements** (maintenance windows, incidents, warnings)
- Toggle announcements active/hidden
- Edit or delete announcements

Announcements appear as banners on the public status page.

## Deploying to Render

1. Push to GitHub
2. New Web Service → connect repo
3. Build: `npm install && npm run build`
4. Start: `npm start`
5. Add env var: `DASHBOARD_SECRET=your_long_secret_here`

> **Note:** Render free tier has ephemeral storage — SQLite data (uptime history + announcements) resets on redeploy. For persistent announcements, upgrade to a paid plan with a disk mount, or switch to an external DB like [Turso](https://turso.tech/) (free SQLite hosting).

## Routes

| Route | Description |
|---|---|
| `/` | Public status page |
| `/admin` | Secret admin dashboard |
| `GET /api/status` | JSON — pings all services, returns results |
| `GET /api/announcements` | JSON — active announcements |
| `POST /api/admin/login` | Admin login |
| `POST /api/admin/logout` | Admin logout |
| `GET /api/admin/announcements` | All announcements (admin) |
| `POST /api/admin/announcements` | Create announcement (admin) |
| `PATCH /api/admin/announcements/:id` | Update announcement (admin) |
| `DELETE /api/admin/announcements/:id` | Delete announcement (admin) |

## Cloud Sync (E2E Encrypted)

Status snapshots are automatically pushed to your BCL backend after every ping.

### How it works

```
Status Page                          BCL Backend
    │                                    │
    ├─ AES-256-GCM encrypt payload       │
    ├─ HMAC-SHA256 sign (iv+ct+tag+ts)   │
    └──── POST /api/v1-00-9/status/cloud ──▶
                                         ├─ Verify HMAC (reject if wrong key)
                                         ├─ Check timestamp (±5 min replay guard)
                                         ├─ AES-256-GCM decrypt
                                         └─ Store in /data/status/data/cloud_status.db
```

Only a sender with `STATUS_CLOUD_KEY` can produce a valid HMAC → backend rejects
everything else with 401. The payload is also encrypted so the wire bytes reveal nothing.

### Setup

**1. Generate a shared key (run once):**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**2. Set it in both places:**

Status page `.env.local`:
```
STATUS_CLOUD_KEY=your_key_here
```

BCL backend `.env`:
```
STATUS_CLOUD_KEY=your_key_here   # exact same value
```

**3. Mount the backend router** (`statusCloud.ts`) in your BCL Express app:
```ts
import statusCloudRouter from './statusCloud';
app.use('/api/v1-00-9/status', statusCloudRouter);
```

**4. That's it.** Every `/api/status` call (every 30s from the public page) will
fire-and-forget an encrypted snapshot to the backend. No extra config needed.

### Retrieve latest snapshot

```bash
curl -H "Authorization: Bearer YOUR_STATUS_CLOUD_KEY" \
  https://api.httpsbuffcowland.in/api/v1-00-9/status/cloud/latest
```

### Data location on backend

```
/data/status/data/cloud_status.db   ← SQLite, up to 2 000 snapshots kept
```
