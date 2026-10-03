# Project Overview

Internal web application for a printer repair shop: customers, their printers, repair orders through a
repair workflow, invoices, worker accounts and database backups. Full-stack TypeScript — a REST API
(Express + Prisma + PostgreSQL) and a React SPA. Arabic-first bilingual interface (Arabic / English).

Last updated: 2026-10-03. For architecture, business rules, data model and the full API reference,
see **ARCHITECTURE.md** (this file stays high-level on purpose).

## Users and Roles

| Role | Can do |
|---|---|
| ADMIN | Everything: manage workers, edit/delete customers, invoices, backups, delete records without history |
| WORKER | Receive printers: create customers and printers, open and update repair orders, move them on the Kanban board, view invoices |

Accounts created or reset by an admin get a temporary password that must be changed at first login.

## Features

| Area | Highlights |
|---|---|
| Customers | Individuals or institutions (tax ID); unique phone; search, sort, pagination; history-safe delete |
| Printers | Belong to a customer; unique serial number; repair history per printer |
| Repair orders | `PR-YYYY-NNNNNN` numbers; multi-step creation wizard; Kanban (drag-and-drop) and table views; status workflow with cancellation before delivery; dashboard stats |
| Invoices | `INV-YYYY-NNNNNN` numbers; items, tax, discount with exact decimal totals; draft-only editing/deletion; printable French invoice in DA with amount in words; PDF export |
| Workers | Create, edit, disable, reset password (temporary password shown once), delete only without history |
| Backups | Manual and scheduled `pg_dump` (Docker), download, restore with automatic safety backup, retention |
| Security | Mandatory strong JWT secret, live account check per request, forced password change |

## Tech Stack

| | Backend | Frontend |
|---|---|---|
| Runtime / build | Node.js ≥ 18, tsx 4 (dev), tsc | Vite 6 |
| Language | TypeScript 5.6 (strict) | TypeScript 5.6 (strict) |
| Framework | Express 4.21 | React 18.3, React Router 7 |
| Data | Prisma 5.22, PostgreSQL ≥ 14 | TanStack Query 5, Axios 1.7 |
| Validation | Zod 3.23 | React Hook Form 7 + Zod 3.23 |
| Auth | jsonwebtoken 9, bcrypt 5 | token in localStorage |
| UI | — | Chakra UI 2.10 (needs Emotion + framer-motion), react-icons 5, dnd-kit 6 |
| Other | helmet 8, cors, morgan, dotenv, node-cron 4 | i18next 26 / react-i18next 17, jsPDF 4, html2canvas 1.4 |

## Getting Started

```bash
# database: PostgreSQL in a Docker container named app-postgres (used by the backup feature)

cd backend
npm install
cp .env.example .env          # set DATABASE_URL and a strong JWT_SECRET (see comments in the file)
npx prisma migrate deploy
npx prisma generate
npm run seed                  # optional demo data; prints the generated initial passwords
npm run dev                   # http://localhost:3001

cd ../frontend
npm install
npm run dev                   # http://localhost:5173 (proxies /api to the backend)
```

## External Services

- PostgreSQL (local Docker container) — the only runtime dependency.
- Google Fonts (Cairo) loaded by the browser.

## Documentation Map

| File | Contents |
|---|---|
| `AGENTS.md` | Working rules for AI agents |
| `MEMORY.md` | Conventions, rules that must not be broken, gotchas — load first |
| `INDEX.md` | Where every source file is and what it does |
| `ARCHITECTURE.md` | Architecture, business rules, data model, API reference, configuration |
| `DECISIONS.md` | Engineering decisions with reasons |
| `TASKS.md` | Pending work and backlog |
| `CHANGELOG.md` | History of changes |
