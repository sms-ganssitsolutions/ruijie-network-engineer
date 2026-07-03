# Contributing to Ruijie Retail Network Engineer Platform

Thank you for your interest in contributing! This project was built by senior Ruijie network engineers to help other engineers deliver consistent, high-quality retail franchise deployments.

We welcome contributions that improve the platform while staying true to **Ruijie best practices** and the **Retail Security Playbook**.

---

## Code of Conduct

- Be respectful and professional
- Focus on practical, field-usable improvements
- All changes should align with Ruijie Cloud-AS, SD-WAN, and security standards
- Keep the dark, clean, operations-focused aesthetic

---

## Getting Started

### Prerequisites

- Node.js 20+
- npm
- Git

### Local Development Setup

```bash
git clone <repository-url>
cd ruijie-retail-network-engineer-app

# Install everything
npm install && cd backend && npm install && cd ../frontend && npm install && cd ..

# Quick demo (recommended)
npm run demo
```

Then open http://localhost:5173

### Available Scripts

| Command           | Description                                      |
|-------------------|--------------------------------------------------|
| `npm run demo`    | Seed database + start both servers (best for development) |
| `npm run dev`     | Start backend + frontend in watch mode           |
| `npm run seed`    | Populate database with HQ + 5 realistic branches |
| `npm run build`   | Build both frontend and backend for production   |

---

## Project Structure

```
ruijie-retail-network-engineer-app/
├── backend/
│   ├── src/
│   │   ├── config/           # Database, environment
│   │   ├── middleware/       # Auth, RBAC
│   │   ├── repositories/     # Data access layer
│   │   ├── services/         # Business logic (branch, sdwan, validators, ai, handover, cloud-as)
│   │   ├── routes/           # Express routes
│   │   └── scripts/          # seed.ts, migrate.ts
│   └── ruijie-network.db     # SQLite database (gitignored)
├── frontend/
│   └── src/
│       ├── components/       # Reusable components (TopologyVisualizer, etc.)
│       ├── pages/            # Route pages
│       └── lib/              # API client
├── docs/                     # Design specs and implementation plans
├── DEMO.md                   # Guided demo script
├── README.md
└── package.json
```

**Key Principle:** Keep Ruijie-specific business logic in the `services/` layer. The frontend should remain relatively thin.

---

## Contribution Workflow

1. **Fork** the repository and create a feature branch from `main`
2. **Make your changes** following the style guide below
3. **Test** your changes (run `npm run demo` and manually verify affected features)
4. **Submit a Pull Request** with a clear description of the change and why it helps Ruijie engineers in the field

---

## Coding Standards

### Backend (Node.js + TypeScript)

- Use the existing layered architecture (`routes → services → repositories`)
- All new business logic should live in `services/`
- Use prepared statements with `better-sqlite3`
- Add proper error handling and logging via the existing `logs` table
- When adding new Ruijie features, reference the relevant playbook section in comments

### Frontend (React + TypeScript + Tailwind)

- Use functional components + hooks
- Keep components focused and reusable
- Follow the existing dark theme variables and component patterns (`card`, `btn-primary`, `input`, etc.)
- Use `lucide-react` for icons
- Add loading states and proper error handling with `react-hot-toast`

### General

- Use **meaningful variable and function names** (especially for Ruijie concepts)
- Add JSDoc / TSDoc comments for public functions and complex logic
- Keep Ruijie terminology consistent (`POS VLAN`, `Same-Subnet SD-WAN`, `Client Isolation`, etc.)

---

## Adding a New Vertical (Example: Hotel or Healthcare)

If you want to extend the platform to another vertical:

1. Create a new service file (e.g. `hotel-template.service.ts`)
2. Define the standard VLAN/SSID plan based on the official Ruijie Vertical Deployment Playbook
3. Add a new "Apply Hotel Template" button (or make the template system extensible)
4. Update the AI rule engine with relevant troubleshooting rules for that vertical
5. Add appropriate demo data in `seed.ts`

We especially welcome contributions that bring the same level of playbook alignment that currently exists for Retail.

---

## Reporting Issues

When reporting bugs or requesting features, please include:

- Steps to reproduce
- Expected vs actual behavior
- Screenshots or console output (if relevant)
- Which role you were logged in as
- Whether you ran `npm run seed` first

---

## License

This project is intended for internal use by Ruijie deployment teams and authorized partners. Please check with your Ruijie representative before distributing or modifying for external use.

---

Thank you for helping make retail franchise network deployments more consistent, secure, and professional.

**Ruijie — Reliable. Intelligent. Scalable.**