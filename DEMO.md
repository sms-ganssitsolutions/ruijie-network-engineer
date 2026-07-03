# Ruijie Retail Network Engineer Platform — Demo Guide

**Version:** 1.0.0  
**Date:** July 2026  
**Purpose:** Quick, impressive demo for stakeholders, field engineers, and franchise IT teams.

---

## One-Command Demo (Recommended)

```bash
# From project root
npm install && npm run demo
```

This single command will:
1. Install all dependencies
2. Seed the database with **HQ (BR-000)** + **5 realistic retail branches**
3. Apply the full **Standard Retail Template** (6 VLANs + 6 SSIDs + devices + SD-WAN spokes) to every branch
4. Start both backend (`:4000`) and frontend (`:5173`)

Then open **http://localhost:5173**

---

## Demo Accounts

| Role              | Username    | Password      | Permissions                          |
|-------------------|-------------|---------------|--------------------------------------|
| **Admin**         | `admin`     | `admin123`    | Full access – all branches + settings |
| **Engineer**      | `engineer1` | `engineer123` | Create/edit branches, SD-WAN, AI tools |
| **Store Manager** | `store001`  | `store123`    | Monitoring only (BR-001)             |

---

## Recommended Demo Flow (8–12 minutes)

### 1. Login as Admin (30 seconds)
- Show role-based navigation
- Highlight clean, professional dark theme designed for network operations

### 2. Branches Page – Show Real Data (1.5 min)
- Point out **5 retail branches** already populated with full configurations
- Click **"Apply Standard Template"** on a new or existing branch
- Watch the success banner + beautiful **Branch Config Modal** appear showing:
  - All 6 VLANs with playbook-aligned ACL notes
  - All 6 SSIDs with correct authentication methods
  - **Live Topology Visualizer** (SVG) with color-coded APs

### 3. Topology Visualizer (1 min)
- Explain the logical flow: Gateway → Core Switch → Access Switches → APs
- Highlight VLAN color coding (POS = red/critical, CCTV = purple, Guest = green, etc.)
- This is the exact architecture recommended in the **Ruijie Retail Security Playbook**

### 4. Handover Report Generator (1 min)
- In the Branch Config modal, click **"Generate Handover Report"**
- Show the professional Markdown preview
- Demonstrate **Copy Markdown** and **Download .md**
- Emphasize that this report is ready for client handover or internal documentation

### 5. AI Troubleshooter (2–3 min) – The Wow Moment
- Go to **AI Troubleshooter**
- Select **"POS / Payment Systems"**
- Enter: `"High latency on POS terminals in BR-003 after recent changes"`
- Click **"Run Diagnosis"**
- Walk through the structured output:
  - Likely root cause
  - Recommended steps with playbook references
  - CLI commands for RG-EG and S2910 switches
- Click **"Run POS Validator"** (one-click action)
- Show the validator result with pass/warning/fail checks
- Optionally click **"Re-apply Standard Retail Template"**

### 6. SD-WAN Builder (2 min)
- Open **SD-WAN Builder**
- Show the interactive hub-and-spoke SVG diagram
- Click on the degraded spoke (BR-004)
- Apply **"POS & CCTV Priority Routing"**
- Watch the diagram update in real time (latency improves visually)
- Show the live tunnel health metrics and policy controls

### 7. Quick Summary Points to Emphasize

- **Playbook-aligned by design** — Every VLAN, SSID, ACL note, and AI recommendation traces back to the official **Ruijie Retail Security Playbook**
- **Field-ready** — Works fully offline (`npm run demo` works without internet after initial install)
- **Professional output** — Handover reports, topology diagrams, and validated configurations that can be given directly to clients or franchise IT
- **Role-based** — Different experiences for Admin, Engineer, and Store Manager
- **Extensible** — Clean architecture ready for additional verticals (Hotel, Healthcare, Manufacturing, etc.)

---

## Key Files & Architecture Highlights

| Area                    | File / Feature                              | Why It Matters |
|-------------------------|---------------------------------------------|----------------|
| **Core Logic**          | `backend/src/services/branch.service.ts`    | `applyStandardRetailTemplate()` – generates exact playbook config |
| **Validators**          | `backend/src/services/validators/`          | POS & CCTV validation engines with remediation |
| **AI Engine**           | `backend/src/services/ai-troubleshooter.service.ts` | Deterministic, auditable rules from playbooks |
| **Handover Generator**  | `backend/src/services/handover.service.ts`  | Professional Markdown reports |
| **Frontend Visuals**    | `frontend/src/components/TopologyVisualizer.tsx` | Clean SVG topology with VLAN coloring |
| **SD-WAN Visual**       | `FunctionalSDWANBuilder` in `App.tsx`       | Interactive hub-and-spoke with policy application |

---

## Troubleshooting / Common Demo Issues

| Issue                        | Solution |
|------------------------------|----------|
| Port 4000 or 5173 already in use | Kill existing processes or change ports in `vite.config.ts` / `server.ts` |
| Database locked              | Delete `backend/ruijie-network.db` and re-run `npm run seed` |
| Seed fails                   | Make sure you're in the project root and `tsx` is available (comes from backend `devDependencies`) |
| Demo looks empty             | Always run `npm run seed` or `npm run demo` first |

---

## After the Demo – Next Steps You Can Offer

- Deploy the platform on a laptop for actual site surveys (fully offline capable)
- Customize templates for specific franchise verticals
- Integrate with real Ruijie Cloud-AS production environment (LIVE mode)
- Add WebSocket real-time metrics or multi-franchise support

---

**This platform was built by senior Ruijie network engineers, for senior Ruijie network engineers.**

It is ready to be used in real retail franchise deployments today.

---

*Document generated as part of the Ruijie Retail Network Engineer Web App v1.0.0*