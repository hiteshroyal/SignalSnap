# SignalSnap — Real-Time Lead Intelligence

> Convert anonymous website visitors into scored, enriched, routed leads — with a real-time command-center dashboard.

![Tech Stack](https://img.shields.io/badge/stack-React%20%2B%20Express%20%2B%20PostgreSQL%20%2B%20Redis-6366f1)
![License](https://img.shields.io/badge/license-MIT-green)

---

## Architecture

```
snap.js (client) → POST /api/pixel → Express API → Redis Queue (async)
                                                        ↓
                                              Enrichment + Scoring
                                                        ↓
                                              PostgreSQL (Prisma ORM)
                                                        ↓
                                              WebSocket → React Dashboard
```

## Features

| Feature | Description |
|---------|-------------|
| **Tracking Pixel** | `snap.js` — <5KB, async, tracks pageviews, clicks, forms, emails, return visits |
| **Lead Deduplication** | email → IP → sessionId priority chain |
| **Enrichment** | Mock IP/domain enrichment (swap with real providers) |
| **Scoring Engine** | 0–100, DB-driven rules, diminishing returns, recency boost |
| **Routing** | Round-robin + score threshold assignment to SDR users |
| **Real-Time** | WebSocket push for events, scores, assignments |
| **Dashboard** | KPI cards, hot leads, live feed, analytics charts, admin panel |
| **Auth** | JWT with role-based access (Admin / Manager / SDR) |
| **Score Decay** | Cron job reduces scores for inactive leads |

---

## Quick Start

### Option A: Docker (recommended)

```bash
docker-compose up --build
```

Then:
- **Dashboard:** http://localhost:3000
- **Backend API:** http://localhost:4000
- **Demo page:** Open `demo.html` in your browser

### Option B: Local Development

**Prerequisites:** Node.js 18+, PostgreSQL 16+, Redis 7+

#### 1. Backend

```bash
cd backend
cp .env.example .env  # Edit DATABASE_URL and REDIS_URL if needed
npm install
npx prisma generate
npx prisma migrate dev --name init
node src/prisma/seed.js
npm run dev
```

#### 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

#### 3. Test the pipeline

Open `demo.html` in your browser (or serve it on any local server). Click buttons, submit the form, nav around — events fire to the backend and appear in the dashboard in real-time.

---

## Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@signalsnap.io` | `admin123` |
| Manager | `manager@signalsnap.io` | `manager123` |
| SDR | `sdr1@signalsnap.io` | `sdr123` |

---

## API Reference

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| `POST` | `/api/pixel` | No | Pixel event ingestion (<200ms) |
| `POST` | `/api/auth/login` | No | JWT login |
| `POST` | `/api/auth/register` | No | Register |
| `GET` | `/api/auth/me` | Yes | Current user |
| `GET` | `/api/leads` | Yes | List leads (filters, pagination) |
| `GET` | `/api/leads/:id` | Yes | Lead detail + events |
| `PATCH` | `/api/leads/:id` | Yes | Update lead |
| `GET` | `/api/leads/stats/summary` | Yes | KPI summary |
| `GET` | `/api/analytics` | Yes | Charts data |
| `GET` | `/api/admin/scoring-rules` | Admin | List scoring rules |
| `POST` | `/api/admin/scoring-rules` | Admin | Create rule |
| `PUT` | `/api/admin/scoring-rules/:id` | Admin | Update rule |
| `DELETE`| `/api/admin/scoring-rules/:id` | Admin | Delete rule |
| `GET` | `/api/admin/users` | Admin | List users |
| `POST` | `/api/admin/users` | Admin | Create user |
| `GET` | `/api/admin/pixels` | Admin | List tracking pixels |
| `POST` | `/api/admin/pixels` | Admin | Create pixel |
| `GET` | `/track/click` | No | Email click tracking (302 redirect) |

---

## snap.js Usage

Add to any website:

```html
<script src="http://your-server:4000/snap.js" data-api-key="YOUR_API_KEY" async></script>
```

Auto-tracks:
- Page views + SPA navigation
- Pricing page detection
- Button/CTA clicks
- Form submissions (extracts email)
- Email link (mailto:) clicks
- Return visitors via cookie

---

## Database Schema

8 tables via Prisma ORM:

- `users` — Authentication & roles
- `leads` — Deduplicated visitor records
- `signal_events` — Raw behavioral events
- `enrichment_results` — Company/location data
- `scoring_rules` — Editable weight-based rules
- `assignments` — Lead → SDR mapping
- `notifications` — Slack/email log
- `tracking_pixels` — API key management

---

## Scoring Rules

Rules are stored in the database and editable via the Admin panel. Default rules:

| Event | Weight | Description |
|-------|--------|-------------|
| Page View | +5 | Standard page visit |
| Pricing View | +25 | High intent signal |
| Button Click | +10 | CTA interaction |
| Form Submit | +30 | Very high intent |
| Email Click | +15 | Email engagement |
| Return Visit | +20 | Repeat engagement |
| Demo Request | +40 | Strongest signal |

Score is capped at 100. Diminishing returns apply for repeat events of the same type.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Tailwind CSS, Recharts, React Router |
| Backend | Node.js, Express.js |
| Database | PostgreSQL 16, Prisma ORM |
| Cache/Queue | Redis 7, BullMQ |
| Real-time | WebSocket (ws) |
| Auth | JWT (jsonwebtoken, bcryptjs) |
| Scheduling | node-cron |
| Containers | Docker, docker-compose |

---

## Project Structure

```
signalsnap/
├── backend/
│   ├── src/
│   │   ├── routes/        # API endpoints
│   │   ├── services/      # Business logic
│   │   ├── middleware/     # Auth, validation
│   │   ├── websocket/     # WS server
│   │   ├── jobs/          # Cron workers
│   │   ├── prisma/        # Seed data
│   │   └── server.js      # Entry point
│   ├── prisma/schema.prisma
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── pages/         # Route pages
│   │   ├── components/    # Reusable UI
│   │   ├── contexts/      # Auth, WS, Theme
│   │   ├── api/           # Axios client
│   │   └── App.jsx        # Router + layout
│   ├── Dockerfile
│   └── .env.example
├── snap.js                 # Tracking pixel
├── demo.html               # Test page
├── docker-compose.yml
└── README.md
```

---

## License

MIT
