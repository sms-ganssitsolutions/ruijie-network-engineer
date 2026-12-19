# Ruijie Retail Network Engineer Web App

**Enterprise-grade platform for Ruijie network engineers managing retail franchise deployments.**

Built by a senior full-stack Ruijie specialist following official Ruijie Cloud Skills, Retail Security Playbook, Vertical Deployment Playbooks, and Enterprise Security Reference (July 2026).

## Key Capabilities

- **Branch Management** — Auto-generate complete retail VLAN/IP/SSID/Switch Port plans per Ruijie Retail Security Playbook (VLAN 10=POS strict isolation + IP-MAC binding, VLAN 40=CCTV complete isolation, etc.)
- **SD-WAN Hub-and-Spoke Builder** — Same-Subnet SD-WAN support, POS/CCTV priority routing, Guest local-breakout, tunnel health dashboard
- **Cloud-AS Integration Layer** — Full proxy with realistic mock mode + live mode. Wrappers for device onboarding, VLAN/SSID creation, SD-WAN join, health & alerts
- **POS / CCTV Validation Engines** — Playbook-enforced checks with remediation guidance
- **AI Troubleshooting Assistant** — Deterministic, auditable rule engine covering POS, CCTV, SD-WAN, Guest Wi-Fi, and Cloud-AS alerts. References specific playbook sections + CLI commands for RG-EG / S2910 / AP series
- **Professional Visualizations** — Network topology (SVG), SD-WAN map with animated tunnels, AP placement planner, Switch port mapper with live PoE analyzer
- **Zero-Touch Deployment Wizard** — Multi-step guided deployment with live progress
- **Handover Documentation Generator** — One-click professional Markdown + printable report containing full config, playbook references, maintenance checklist, and escalation paths
- **Franchise Monitoring Dashboard** — Branch health, gateway metrics, AP/Switch PoE load, POS latency, CCTV bandwidth, SD-WAN uptime
- **Role-Based Access** — Admin (HQ), Engineer (Deployment), Store Manager (Monitoring only)

## Technology Stack

**Backend**
- Node.js + Express + TypeScript
- better-sqlite3 (embedded, zero-config)
- JWT + bcrypt + RBAC
- Clean layered architecture (routes → services → repositories)

**Frontend**
- Vite + React 18 + TypeScript
- TailwindCSS (dark-first Ruijie corporate theme)
- React Router v6 + role guards
- Recharts + custom SVG visualizations
- Fully responsive (desktop primary, excellent on tablet/phone for store managers)

## Quick Start (Local Development)

### Fastest Way to Demo (Recommended)

```bash
# 1. Install all dependencies (root + backend + frontend)
npm install && cd backend && npm install && cd ../frontend && npm install && cd ..

# 2. One-command demo: Seed realistic data + start both servers
npm run demo
```

This single command will:
- Create **HQ (BR-000)** + **5 realistic retail branches** (BR-001 to BR-005)
- Apply the full **Standard Retail Template** (6 VLANs + 6 SSIDs + devices + SD-WAN spokes) to every branch
- Start both the backend and frontend development servers

Then open **http://localhost:5173**

### Manual / Step-by-Step

```bash
# Install dependencies
npm install
cd backend && npm install && cd ../frontend && npm install && cd ..

# Seed realistic demo data (HQ + 5 branches with full playbook configs)
npm run seed

# Start development servers
npm run dev
```

**Frontend:** http://localhost:5173  
**Backend:**  http://localhost:4000

### Demo Accounts (after running `npm run seed` or `npm run demo`)

| Role            | Username     | Password     | Access                          |
|-----------------|--------------|--------------|---------------------------------|
| **Admin**       | `admin`      | `admin123`   | Full access (HQ + all branches) |
| **Engineer**    | `engineer1`  | `engineer123`| Deployment + all tools          |
| **Store Manager** | `store001` | `store123` | Monitoring only (BR-001)        |

### API Authentication

All `/api/v1` endpoints require a JWT except `GET /api/v1/health`, `GET /api/v1`, and `POST /api/v1/auth/login`.

```bash
# Obtain a token
curl -X POST http://localhost:4000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"admin123"}'

# Call a protected endpoint
curl http://localhost:4000/api/v1/branches \
  -H "Authorization: Bearer <token>"
```

- Config-changing actions (create branch, apply template, Cloud-AS onboard) require the `admin` or `engineer` role; store managers get read/monitor access and the AI troubleshooter.
- Set a strong `JWT_SECRET` in `.env`; the server refuses to start in production with the default/placeholder value. Token lifetime is configurable via `JWT_EXPIRES_IN` (default `8h`).

## Architecture & Ruijie Compliance

All business logic is deliberately aligned with:
- Ruijie Retail Security Playbook (VLAN strategy, POS/CCTV hardening, authentication recommendations)
- Vertical Deployment Playbooks (Retail section)
- Enterprise + Security Reference
- Cloud-AS API patterns used in real deployments

The AI Troubleshooter and validators are **traceable** to specific playbook sections so field engineers can defend every recommendation during audits or franchise reviews.

## Cloud-AS Integration

The app ships with a powerful **mock mode** (default) that realistically simulates Cloud-AS responses and mutates local state. This allows full offline use during site surveys or when credentials are not yet provisioned.

To switch to live mode:
1. Go to **Settings** page
2. Set mode to `LIVE`
3. Provide your Cloud-AS base URL and API key
4. Restart backend (or implement hot-reload of config)

All proxy calls are logged with full request/response for audit and replay.

## Deployment Notes for Field Engineers

- The entire app (backend + SQLite DB) can run from a laptop during branch deployments.
- No internet required for core configuration, validation, AI diagnostics, and handover document generation.

## Docker Deployment (Simple)

```bash
# Build and run everything
docker compose up --build

# Run in background
docker compose up -d --build
```

- Frontend: http://localhost
- Backend:  http://localhost:4000

> The SQLite database persists via Docker volume. Re-seed with `docker compose run backend npm run seed` if needed.

## CI/CD

A GitHub Actions CI pipeline (`.github/workflows/ci.yml`) runs automatically on every push and pull request.

**Features:**
- Linting + building of both frontend and backend
- Docker image build validation with **Registry Cache (GHCR)**
- Seed script verification
- Uses `mode=max` for optimal Docker layer caching

This ensures high code quality and fast, reliable Docker builds.

## Project Structure

```
ruijie-retail-network-engineer-app/
├── backend/
│   ├── src/
│   │   ├── config/          # DB connection, env
│   │   ├── middleware/      # auth, rbac, logging
│   │   ├── repositories/    # Data access layer
│   │   ├── services/        # Business logic (branch, sdwan, validators, ai, cloud-as, handover)
│   │   ├── routes/          # Express routes
│   │   └── scripts/         # seed.ts, migrate.ts
│   └── ruijie-network.db    # Created on first run
├── frontend/
│   └── src/
│       ├── components/      # Reusable (TopologyVisualizer, SdwanMap, VlanTable, etc.)
│       ├── pages/           # All 10+ pages
│       ├── contexts/        # AuthContext
│       ├── lib/             # api.ts (axios instance)
│       └── ...
├── docs/
│   └── superpowers/         # Design spec + Implementation plan (this project followed rigorous process)
├── README.md
└── package.json
```

## Next Steps / Roadmap (Post v1.0)

- WebSocket real-time metrics push
- Multi-franchise / multi-tenant support
- Integration with actual Ruijie Cloud-AS production APIs (certificate auth)
- Mobile PWA enhancements for store managers
- Expanded vertical playbooks (Hotel, Healthcare, Manufacturing) using same core engine

---

**This platform was designed and built to the exacting standards expected by senior Ruijie deployment teams and franchise IT organizations.**

For a guided demo experience with talking points and feature walkthrough, see **[DEMO.md](./DEMO.md)**.

For questions or enhancements, contact your deployment lead.

**Ruijie — Reliable. Intelligent. Scalable.**