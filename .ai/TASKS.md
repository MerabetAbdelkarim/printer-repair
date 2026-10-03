# Task Tracker

## Pending

- None

## Hosting preparation (Vercel + Render + Neon)

- [x] Backup feature switchable and off by default (Neon backups instead)
- [x] Rate limiting on login and change-password; `TRUST_PROXY=3` set on Render and verified (real IP for direct requests, spoofing ignored)
- [x] Prisma for Neon: decided on the direct connection string + `connect_timeout=15` (no code change)
- [x] Verify the production build: backend `npm run build && npm start`, frontend `npm run build` (fixed invalid-id 500s and HTML 404s found on the way)
- [x] `frontend/vercel.json`: rewrite `/api/*` to Render and SPA fallback — **replace the placeholder Render URL** once the service exists
- [x] Render service live (Frankfurt): build `npm ci --include=dev && npx prisma generate && npm run build`, start `npx prisma migrate deploy && npm start`
- [x] Neon: project in Frankfurt, migrations applied, first admin created (clean database, no demo data)
- [ ] **Reset the Neon `neondb_owner` password** (it appeared in a chat) and update `DATABASE_URL` on Render
- [x] Site live: https://printer-repair-alpha.vercel.app — first admin login done (2026-10-03)
- [ ] Decide on Render plan (free tier sleeps after inactivity; first request is slow)
- [ ] Create the workers' accounts from the Workers page

## Backlog (from the known limitations in ARCHITECTURE.md §11)

- [ ] Automated tests (API: services and routes; UI: critical flows such as delete dialogs and forced password change).
- [ ] Record the technician assigned to a repair order (today only `createdBy` is stored).
- [ ] Store scheduled backups with their own type instead of `MANUAL`.
- [ ] Add a foreign key for `InvoiceItem.repairOrderId`.
- [ ] Single source for repair-order status transitions (shared module or served by the API).
- [ ] Remove the unused `multer` / `@types/multer` (backend) and move `@types/node-cron` to devDependencies. Keep `framer-motion`: it is a peer dependency of Chakra UI 2.
- [ ] Structured server logging (daily files with retention) and an audit log of user actions.

## In Progress

- None

## Completed

- [x] 2026-10-03 — Audit fixes 1–10 and 7b (see CHANGELOG.md, DECISIONS.md):
  - [x] 1 Restrict deletes / preserve history (workers disabled instead of deleted; customers and printers with history kept)
  - [x] 2 Mandatory strong JWT secret; `.env.example` fixed
  - [x] 3 Disabled or deleted users refused immediately
  - [x] 4 Migration history repaired (baseline)
  - [x] 5 Workers can create customers from the order wizard
  - [x] 6 Cancellation rule unified (any time before delivery)
  - [x] 7 Race-free order and invoice numbering
  - [x] 7b Issued invoices cannot be deleted or have their amounts changed
  - [x] 8 Decimal money with exact rounding
  - [x] 9 Failed login no longer reloads the page; translated login errors
  - [x] 10 No default passwords; temporary passwords and forced change (with show/hide toggles)
  - [x] 11 Housekeeping: removed perf scripts, root node_modules, stale logs, `start_server.bat` and empty `backend/uploads/`; unified ARCHITECTURE.md; updated `.ai/`; `.gitignore` + `.gitattributes`; git repository initialised
- [x] 2026-07-04 — Create `.ai/` documentation folder with AGENTS.md, PROJECT.md, ARCHITECTURE.md, MEMORY.md, INDEX.md, DECISIONS.md, TASKS.md, CHANGELOG.md
- [x] 2026-07-04 — Implement Phase 3: Printer Reception & Repair Order Management
  - [x] Prisma: Add RepairOrder, Printer, PrinterImage models with relations
  - [x] Backend: Create repair order CRUD (controller, service, repository, validators, routes)
  - [x] Backend: Create image upload endpoint with multer (later removed)
  - [x] Backend: Auto-generate order numbers (PR-YYYY-NNNNNN)
  - [x] Frontend: Add Repair Orders nav to sidebar
  - [x] Frontend: Create RepairOrdersPage (list with search/filter/sort/pagination)
  - [x] Frontend: Create CreateRepairOrderPage (multi-step wizard)
  - [x] Frontend: Create RepairOrderDetailsPage (details + receipt)
  - [x] Frontend: Create PrinterForm component
  - [x] Frontend: Add i18n translations (EN + AR)
  - [x] Frontend: Update routes with repair order paths
