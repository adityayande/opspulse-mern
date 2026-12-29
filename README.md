# OpsPulse — Cloud Incident, Service & Runbook Tracker (MERN Stack)

**OpsPulse** is a full-stack MERN application built for small DevOps and SRE teams to track production incidents, manage microservice health, and link repeatable recovery runbooks directly to active outages.

---

## Practical Problem & Solution

During production incidents, small engineering teams often juggle spreadsheets, chat threads, and scattered markdown notes to track impact, ownership, and mitigation steps. That fragmentation slows down triage and makes post-incident reviews painful.

**OpsPulse** centralizes the core operational workflow into one lightweight web app:
- **Incident Lifecycle Management:** Create, filter, sort, paginate, and transition incidents through `open` → `investigating` → `mitigated` → `resolved` with automatic `resolvedAt` timestamps and an audited timeline.
- **Service Catalog:** Maintain microservices with environment (`production`, `staging`, `development`), health status (`operational`, `degraded`, `outage`, `maintenance`), owner team, deployed version, repo URL, and live active-incident counts.
- **Executable Runbooks:** Store tagged recovery playbooks with ordered troubleshooting steps and copy-ready CLI commands, linked directly to services and incidents.
- **Live Operations Dashboard:** Compute real-time KPIs (active incidents, critical SEV-1 count, healthy service %, and Mean Time To Resolve / MTTR) plus severity and status distribution charts.
- **JWT Authentication & Security:** Register/sign in with bcrypt-hashed passwords, protected API routes, Zod validation, Helmet headers, CORS allow-listing, rate limiting, and centralized error handling.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, React Router 6, Tailwind CSS 3, Recharts, Lucide Icons |
| **Backend** | Node.js (>=20), Express 4, Zod validation, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, Morgan, `express-rate-limit` |
| **Database** | MongoDB with Mongoose 8 (plus optional `mongodb-memory-server` mode for zero-config evaluation & automated tests) |
| **Testing** | Node.js built-in test runner (`node:test`), `node:assert/strict`, Supertest, `mongodb-memory-server` |
| **Dev Tooling** | Docker Compose (local MongoDB 7), npm scripts, Code0 VS Code extension |

---

## Application Architecture

```mermaid
flowchart LR
  Browser["React + Vite Client\n(:5173)"] -->|"REST JSON + Bearer JWT\n(/api proxy)"| Express["Express API Server\n(:5000)"]
  Express --> MW["Security & Middleware\nHelmet • CORS • Rate Limit • JWT • Zod"]
  MW --> Ctrl["Controllers\nAuth • Dashboard • Services • Incidents • Runbooks"]
  Ctrl --> Models["Mongoose ODM Models\nUser • Service • Incident • Runbook"]
  Models --> DB[("MongoDB\n(Local / Docker / Atlas / In-Memory Demo)")]
```

### Folder Structure

```text
opspulse-mern/
├── docker-compose.yml              # Local MongoDB 7 container
├── package.json                    # Root convenience scripts
├── docs/
│   ├── CODE0_ACTIVITIES.md         # Guide & template for mandatory Code0 activities
│   └── screenshots/                # Application UI screenshots
├── server/
│   ├── .env.example
│   ├── src/
│   │   ├── app.js                  # Express app factory (security, routes, errors)
│   │   ├── server.js               # Entry point & graceful shutdown
│   │   ├── config/                 # env.js, db.js
│   │   ├── models/                 # User, Service, Incident, Runbook schemas
│   │   ├── middleware/             # auth, validate (Zod), notFound, errorHandler
│   │   ├── validators/             # Request schemas per resource
│   │   ├── controllers/            # Business logic & MongoDB queries/aggregations
│   │   ├── routes/                 # Modular REST routers under /api/*
│   │   ├── utils/                  # AppError, asyncHandler, jwt, strings
│   │   └── seed/                   # Idempotent seedData.js + CLI runSeed.js
│   └── tests/
│       └── api.test.js             # End-to-end API integration tests
└── client/
    ├── .env.example
    ├── vite.config.js              # /api proxy to localhost:5000
    └── src/
        ├── api/client.js           # Structured fetch wrapper + token handling
        ├── context/                # AuthContext, ToastContext
        ├── components/             # Layout, Modal, ConfirmDialog, Badges, Charts
        ├── pages/                  # Login, Dashboard, Incidents, Detail, Services, Runbooks
        └── utils/format.js         # Timestamps, duration, safe URLs
```

---

## REST API Overview

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server uptime and MongoDB connection status |
| `POST` | `/api/auth/register` | Public | Create user account and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | JWT | Fetch current authenticated user |
| `GET` | `/api/dashboard/summary` | JWT | KPI metrics, MTTR, chart aggregations, recent activity |
| `GET` / `POST` | `/api/services` | JWT | List/filter services with active incident counts; create service |
| `GET` / `PATCH` / `DELETE` | `/api/services/:id` | JWT | Get detail, update, or delete (blocked if incidents reference it) |
| `GET` / `POST` | `/api/runbooks` | JWT | List/search runbooks; create runbook with steps & tags |
| `GET` / `PATCH` / `DELETE` | `/api/runbooks/:id` | JWT | Get, update, or delete runbook (unlinks from incidents) |
| `GET` / `POST` | `/api/incidents` | JWT | Search/filter/sort/paginate incidents; create with auto `INC-xxx` key |
| `GET` / `PATCH` / `DELETE` | `/api/incidents/:id` | JWT | Get full detail, update/transition status with audit entries, delete |
| `POST` | `/api/incidents/:id/timeline` | JWT | Append investigation comment to incident audit timeline |

---

## Installation & Execution

### Prerequisites
- **Node.js** `>= 20` and **npm**
- **MongoDB** (choose one: MongoDB Atlas, local `mongod`, Docker Compose, **or** built-in zero-config `--memory` mode for quick evaluation)

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

Copy the example env files:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

> On Windows PowerShell, use `Copy-Item server\.env.example server\.env` and `Copy-Item client\.env.example client\.env`.

Set `MONGODB_URI` and a strong `JWT_SECRET` in `server/.env`.

### 3A. Run with Real MongoDB (Docker Compose / Local / Atlas)

```bash
# Optional: start local MongoDB 7 via Docker Compose
docker compose up -d

# Seed realistic demo services, runbooks, incidents, and demo account
npm run seed

# Terminal 1 — Backend API (http://localhost:5000)
npm run dev:server

# Terminal 2 — Frontend Vite App (http://localhost:5173)
npm run dev:client
```

### 3B. Zero-Config Demo Mode (No Local MongoDB Needed)

Uses `mongodb-memory-server` with automatic idempotent demo seeding:

```bash
# Terminal 1 — Backend API with in-memory MongoDB
npm run dev:demo

# Terminal 2 — Frontend Vite App (http://localhost:5173)
npm run dev:client
```

### Demo Credentials

- **Email:** `demo@opspulse.dev`
- **Password:** `DemoPass123!`
- Or click **"Try Demo SRE Account"** on the login page.

### Production Build

```bash
npm run build
```

---

## Screenshots

### Operations Dashboard
![OpsPulse Operations Dashboard](docs/screenshots/dashboard.png)

> Tip: After completing your Code0 development activities in VS Code, you can add additional screenshots (`login.png`, `incidents.png`, `incident-detail.png`, `services.png`, `runbooks.png`) inside `docs/screenshots/` or record a short 60–90 second Loom/screen recording demo to attach alongside your GitHub link.

---

## Testing & Verification

### Automated Backend Integration Tests

Runs end-to-end API tests against an isolated in-memory MongoDB instance using `node:test` and `supertest`:

```bash
npm test
```

Tests verify:
- `/api/health` database connectivity check
- Unauthorized request rejection (`401`)
- Registration, duplicate email rejection (`409`), login success/failure, password hash exclusion
- Service CRUD, URL validation (`400`), duplicate slug rejection (`409`), deletion guard when linked to incidents (`409`)
- Runbook CRUD, category/search filtering, tag normalization/deduplication
- Incident auto-keying (`INC-xxx`), filtering, timeline comments, lifecycle transitions maintaining/clearing `resolvedAt`
- Dashboard KPI/MTTR calculation and chart series structure
- Malformed ObjectId (`400`) and missing resource (`404`) handling

### Known Limitations

- **Single-tenant workspace:** All authenticated users share the same services, incidents, and runbooks (role-based write restrictions per team are not yet implemented).
- **No real-time WebSockets / push alerts:** Dashboard refreshes on demand or navigation rather than streaming via Socket.IO/SSE.
- **No external alerting webhooks:** Does not yet ingest PagerDuty/Prometheus/Alertmanager webhooks or send Slack/email notifications.
- **Local JWT storage:** Auth tokens are stored in `localStorage` for simplicity across separate dev origins; production deployments should migrate to `HttpOnly; Secure; SameSite` cookies.
- **Demo mode persistence:** Running with `npm run dev:demo` (`--memory`) stores data in memory and resets on server restart; use a real `MONGODB_URI` for persistent storage.

---

## Code0 Usage Experience (3–5 Development Activities)

> **Action required before submission:** Complete 3–5 real development/review sessions using the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) and replace the template entries below with your actual observations and verification steps. See [`docs/CODE0_ACTIVITIES.md`](docs/CODE0_ACTIVITIES.md) for a step-by-step guide tailored to this repository.

1. **[Activity 1 — e.g., Security & Middleware Review]**  
   - *How Code0 helped:* `[Fill in after running Code0 on server/src/middleware/]`  
   - *Independently verified:* `[Fill in what you tested/checked]`  
   - *Final outcome:* `[Fill in the change or confirmation]`

2. **[Activity 2 — e.g., Feature Enhancement]**  
   - *How Code0 helped:* `[Fill in after implementing a feature with Code0]`  
   - *Independently verified:* `[Fill in manual/automated verification]`  
   - *Final outcome:* `[Fill in outcome]`

3. **[Activity 3 — e.g., MongoDB Schema & Aggregation Review]**  
   - *How Code0 helped:* `[Fill in after reviewing Incident.js & dashboardController.js]`  
   - *Independently verified:* `[Fill in what you verified]`  
   - *Final outcome:* `[Fill in outcome]`

4. **[Activity 4 — e.g., Integration Test Expansion]**  
   - *How Code0 helped:* `[Fill in after adding edge-case tests in server/tests/api.test.js]`  
   - *Independently verified:* `[Fill in npm test results]`  
   - *Final outcome:* `[Fill in outcome]`
