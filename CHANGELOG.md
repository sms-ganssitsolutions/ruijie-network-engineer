# Changelog

All notable changes to the Ruijie Retail Network Engineer Platform will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] - 2026-07-03

### Added
- Full-stack Ruijie Retail Network Engineer Web Application
- Role-based access control (Admin, Engineer, Store Manager)
- Branch management with auto-generation of Standard Retail Template
  - 6 VLANs + 6 SSIDs aligned with Ruijie Retail Security Playbook
  - Sample devices and SD-WAN spoke records
- Interactive **Network Topology Visualizer** (SVG) with VLAN color coding
- **SD-WAN Hub-and-Spoke Builder** with live tunnel health and routing policy application
- **AI Troubleshooting Assistant** with deterministic, playbook-driven diagnostics and one-click remediation actions
- **POS and CCTV Validation Engines** with structured pass/warning/fail results
- Professional **Handover Documentation Generator** (Markdown with copy/download)
- Cloud-AS proxy layer with realistic **MOCK mode** (fully offline capable)
- One-command demo setup (`npm run demo`)
- Comprehensive documentation:
  - `README.md` with quick start
  - `DEMO.md` guided demo script
  - `VIDEO-SCRIPT.md` for 3–4 minute demo video
  - `CONTRIBUTING.md`
- Docker support (`docker-compose.yml` + multi-stage Dockerfiles + nginx API proxy)
- Professional ASCII banner on backend startup
- Seed script with HQ + 5 realistic retail branches

### Changed
- Improved Quick Start experience in README
- Enhanced health check endpoint with more diagnostic information

### Security
- JWT-based authentication with role guards
- Helmet + CORS configured
- Sensitive fields (PSK, passwords) never returned in API responses

---

## [Unreleased]

### Planned
- WebSocket real-time metrics
- Multi-franchise / tenant support
- Real Cloud-AS LIVE mode integration
- Expanded vertical templates (Hotel, Healthcare, Manufacturing)
- Mobile PWA improvements for Store Managers

---

**Note:** This platform was developed following rigorous internal design and implementation processes to ensure alignment with official Ruijie Cloud Skills, Retail Security Playbook, and enterprise deployment standards.