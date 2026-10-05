# Changelog

## 2026-10-05 — Fixes from the exploratory test

Found by browsing every page (admin and worker, Arabic and English, desktop and 390px phone) and in the user's
Chrome; each fix verified in a browser (18/18 checks) against the local data.

- **Printers without a serial number** — empty optional text was stored as `''`; on the unique `Printer.serialNumber`
  only one such printer could exist, every later one failed with 409. New `validators/common.ts` `optionalText`
  (trim, empty → `NULL`) for printer serial/type/color and customer secondary phone/city/address/notes/tax ID;
  migration `empty_optional_text_to_null` normalises existing rows. Serial numbers can now be cleared.
- **Phone and tablet layout** — the 260px sidebar was always shown; below 992px it is now a drawer opened from a
  top bar (`Sidebar.tsx`: `SidebarContent`, `Sidebar`, `MobileTopBar`; `MainLayout.tsx`). Order wizard: step numbers only
  on phones, customer table scrolls in its box. All 12 pages fit a 390px screen.
- **Invoices for workers** — create, delete and status controls are admin-only in the UI too (they got a silent 403).
- **Invoice status menu** — offers only the allowed next statuses (`INVOICE_STATUS_TRANSITIONS`, kept in sync with the
  backend) and shows success/failure messages.
- **English text in the Arabic UI** — customer and password form validation translated; server messages translated by
  `frontend/src/utils/apiError.ts` (`apiErrorMessage`); pagination texts; "Generating PDF" text.
- **Empty tables** — a search with no results said "failed to load"; now "no matching customers/workers".
- **Invoice page 9999px wide in RTL** — the off-screen PDF source is `position: fixed` (PDF still generated).
- **Dashboard total** — mentions how many archived orders it includes (no status card shows them).
- **Board counters** — refreshed after a drag (they kept the old value until reload); drag failures show the reason.
- `InfoRow` renders its value in a `div` (a `<p>` inside `<p>` warning on the order page).

## 2026-10-03 — Audit fixes

Full project review followed by fixes in order of severity. Every change was verified against the running
server with API scripts and, for UI flows, in a real browser. A database backup was taken before each
migration (`backend/backups/manual_before_*.sql`).

### Data integrity
- **Restrict deletes, preserve history** — migrations `baseline_sync_existing_schema` and `restrict_deletes_preserve_history`; endpoints `GET /users/:id/dependencies` and `GET /customers/:id/dependencies`; delete dialogs on the Workers and Customers pages (delete when there is no history, otherwise "Disable worker"); printer delete blocked when it has orders; `ConfirmDialog` accepts rich content; new `ui/HistoryCounts`.
- **Migrations repaired** — baseline migration for the tables created with `db push`; orphan `_prisma_migrations` row `add_workflow_models` removed.
- **Concurrent numbering** — `utils/numbering.ts` (advisory lock); order and invoice creation moved into locked transactions. Before: 1 of 10 simultaneous requests succeeded. After: 25 of 25, with sequential numbers.
- **Decimal money** — migration `invoice_amounts_decimal`; exact totals in `invoiceService`; validation of at most 2 decimals; invoice items replaced atomically (nested write) instead of delete-then-update.
- **Issued invoices are final** — delete and amount edits limited to drafts.
- **Errors** — `errorHandler` maps Prisma P2002 and P2003 to 409 instead of a 500 exposing internal paths.

### Security
- **JWT secret** — mandatory and validated at startup; `.env.example` fixed (a missing newline left `JWT_SECRET` unset); placeholder removed from the README. The live secret was rotated by the user.
- **Live account check** — `authenticate` refuses disabled or deleted users immediately and uses the stored role; admins cannot disable themselves.
- **Passwords** — migration `user_must_change_password`; random temporary passwords (`utils/password.ts`); forced-change page `ChangePasswordRequiredPage` with the shared `ChangePasswordForm` (show/hide toggle per field); reset confirmation and one-time display with a copy button; seed without fixed passwords; all existing accounts flagged.

### Business logic and UX
- Workers can create customers from the repair-order wizard (was 403).
- Cancellation allowed at any status before delivery, never after; backend and frontend transition maps unified.
- Login: a wrong password no longer reloads the page; translated messages for invalid credentials, disabled account and unreachable server; `/login?session=expired` notice; stored user cleared on 401.
- Invoice preview rounds like the server; amounts always shown with 2 decimals; amount in words computed in whole cents.

### Hosting preparation
- Production proxy setup measured and fixed: every request reached the API as `::1` (shared rate-limit counter). Per-account login limit now keyed by username only (10/15 min); `TRUST_PROXY=3` on Render, verified live (direct requests resolve to the real IP, spoofed entries ignored). Temporary `/health` diagnostics removed; `/api/health` added for checks through Vercel.
- React 19.0.0-rc → **18.3.1** (commit `188ae0d`, by the user): React 18 is the version Chakra UI 2 is built for, and the code uses no React 19-only API. Re-verified on React 18: type-check, delete dialog, Kanban board, invoice modal — no JS errors.
- `framer-motion` 11.11.11 → 11.18.2: the old version declares React 18 only, so a clean `npm install` (as on Vercel) failed with ERESOLVE against React 19. 11.18 supports `^18 || ^19`. Verified with a clean install + build and the Chakra dialogs in a browser.
- `npm run create-admin` (`src/prisma/createAdmin.ts`) for the first admin on a fresh database. Verified on an empty database: all 11 migrations apply and the result matches `schema.prisma` exactly; a second run changes nothing.
- Code pushed to the private GitHub repository `MerabetAbdelkarim/printer-repair` (no `.env`, dumps or builds on the remote — checked).
- `frontend/vercel.json` (API rewrite to Render — placeholder URL until the service exists —, SPA fallback, immutable asset caching, security headers) and a Deployment section in the README.
- Production build verified: backend `npm run build` + `node dist/server.js` with `NODE_ENV=production` (paths to `.env`/backups resolve from `dist/`, error details hidden); frontend `npm run build` served with `vite preview` and checked in a browser (no JS errors, data pages load).
- Fixes found by that check: strict route-id parsing (`utils/params.ts`, used by all controllers) so invalid ids return 400 instead of 500; JSON 404 for unknown `/api` paths instead of Express's HTML page.
- Neon: direct connection string with `connect_timeout=15`, no pooler (see DECISIONS.md).
- Login and change-password rate limiting (`express-rate-limit`, new `middleware/rateLimit.ts`); `TRUST_PROXY` setting for `app.set("trust proxy")`; translated 429 message on the login and password forms. Verified: blocking after 5 failures, correct password refused while blocked, successful logins never counted, spoofed `X-Forwarded-For` does not bypass the limit.
- Backup feature behind `BACKUP_FEATURE_ENABLED` (default off): routes return 404 except `GET /api/backups/feature`, scheduler not started, Settings section hidden. Files: `config/backup.ts`, `routes/backupRoutes.ts`, `scheduler/backupScheduler.ts`, `.env.example`, `frontend/src/services/backupService.ts`, `frontend/src/pages/SettingsPage.tsx`.

### Housekeeping
- Removed the obsolete Playwright performance scripts (`perf-*.js`, `performance-measure.js`), `perf-results/`, the root `node_modules/`, five stale `.log` files and `start_server.bat` (hard-coded path; replaced by `npm run dev` now, and by a hosting setup later).
- Git repository initialised (branch `main`). `.gitignore` now also excludes `backend/backups/`, `*.sql` except migrations, `*.tsbuildinfo` and every `.env.*` except `.env.example`; `.gitattributes` keeps LF line endings. Empty leftover `backend/uploads/` removed.
- Documentation unified: `.ai/ARCHITECTURE.md` rewritten from the current code, root `ARCHITECTURE.md` removed, all `.ai/` files updated.

## 2026-07-06 → 2026-08-28 — Features added without changelog entries (reconstructed on 2026-10-03)

Reconstructed from migrations, file dates and the code; exact dates are unknown.
- **Printers as a standalone entity** (migration `add_printer_standalone_entity`, about 07-06): `Printer` belongs to `Customer`; printer pages; printer search step in the order wizard.
- **Tables** (about 07-07): shared `table/DataTable`, `TableView`, URL-driven filters, sorting and pagination.
- **Kanban board** (by 08-28): `KanbanBoard` with dnd-kit, `useKanban`, `BoardStats`, `OrderDrawer`, `RepairOrderEditModal`; `/repair-orders/kanban` and `/repair-orders/stats` endpoints; status transition rules.
- **Invoices**: `Invoice` and `InvoiceItem` models, list page with creation modal, printable invoice (French, DA, amount in words), PDF export with jsPDF and html2canvas.
- **Backups** (by 08-28): `Backup` and `BackupLog` models, manual and scheduled `pg_dump` through Docker, restore with safety backup and checksum, retention, section in Settings.
- **Customers**: institution flag and tax ID.
- The Invoice, Backup and BackupLog tables were created with `prisma db push` (no migration); fixed by the 2026-10-03 baseline migration.

## 2026-07-04

### Created `.ai/` documentation infrastructure
- **Files created**: `.ai/AGENTS.md`, `.ai/PROJECT.md`, `.ai/ARCHITECTURE.md`, `.ai/MEMORY.md`, `.ai/INDEX.md`, `.ai/DECISIONS.md`, `.ai/TASKS.md`, `.ai/CHANGELOG.md`
- **Summary**: Added AI-friendly documentation folder with operating rules, project docs, architecture docs, persistent memory, searchable index, decision log, task tracker, and changelog.
- **Reason**: Optimize the codebase for AI coding agents; reduce unnecessary context loading; enforce documentation discipline.

### Removed attachments/images section from repair order flow
- **Files modified**: `backend/prisma/schema.prisma`, `backend/src/types/index.ts`, `backend/src/validators/repairOrder.ts`, `backend/src/repositories/repairOrderRepository.ts`, `backend/src/controllers/index.ts`, `backend/src/routes/index.ts`, `backend/src/app.ts`
- **Files deleted**: `backend/src/controllers/uploadController.ts`, `backend/src/routes/uploadRoutes.ts`, `frontend/src/components/ImageUploader.tsx`
- **Files modified**: `frontend/src/types/index.ts`, `frontend/src/services/repairOrderService.ts`, `frontend/src/pages/CreateRepairOrderPage.tsx`, `frontend/src/pages/RepairOrderDetailsPage.tsx`, `frontend/src/i18n/locales/en.json`, `frontend/src/i18n/locales/ar.json`
- **Summary**: Removed PrinterImage model from schema (migration `remove_printer_image`), removed image upload controller/routes, removed ImageUploader component, removed images step from creation wizard, removed images section from detail page and receipt, cleaned up i18n keys.
- **Reason**: Simplify the repair order creation flow - attachments/images are not needed for the current phase.

### Implemented Phase 3: Printer Reception & Repair Order Management

#### Database
- **Files modified**: `backend/prisma/schema.prisma`
- **Summary**: Added RepairOrder, Printer, PrinterImage models with relations to Customer and User. Added migration `add_repair_order_models`.
- **Reason**: Store repair orders, printer info, and uploaded images.

#### Backend
- **Files created**:
  - `backend/src/controllers/repairOrderController.ts` — CRUD endpoints
  - `backend/src/services/repairOrderService.ts` — Business logic + order number generation
  - `backend/src/repositories/repairOrderRepository.ts` — Data access with search/pagination
  - `backend/src/routes/repairOrderRoutes.ts` — Route definitions
  - `backend/src/validators/repairOrder.ts` — Zod validation schemas
  - `backend/src/controllers/uploadController.ts` — Image upload handler
  - `backend/src/routes/uploadRoutes.ts` — Multer upload config + route
- **Files modified**: `backend/src/app.ts`, `backend/src/controllers/index.ts`, `backend/src/services/index.ts`, `backend/src/repositories/index.ts`, `backend/src/validators/index.ts`, `backend/src/routes/index.ts`, `backend/src/types/index.ts`
- **Summary**: Full CRUD for repair orders with auto-generated order numbers (PR-YYYY-NNNNNN), image upload via multer, static file serving for uploads.
- **Dependencies added**: multer, @types/multer

#### Frontend
- **Files created**:
  - `frontend/src/pages/RepairOrdersPage.tsx` — List with search, status filter, sort, pagination, delete
  - `frontend/src/pages/CreateRepairOrderPage.tsx` — Multi-step wizard (customer → printer → images → review)
  - `frontend/src/pages/RepairOrderDetailsPage.tsx` — Detail view with QR code, images, printable receipt
  - `frontend/src/components/PrinterForm.tsx` — Printer fields with accessories checkboxes
  - `frontend/src/components/ImageUploader.tsx` — Multi-image upload with preview and removal
  - `frontend/src/services/repairOrderService.ts` — API client for repair orders + image upload
- **Files modified**: `frontend/src/services/index.ts`, `frontend/src/routes/index.tsx`, `frontend/src/components/Sidebar.tsx`, `frontend/src/types/index.ts`, `frontend/src/i18n/locales/en.json`, `frontend/src/i18n/locales/ar.json`
- **Summary**: Full repair order management UI with multi-step creation (customer → printer → review), QR code on receipt, printable receipt with shop info, customer signature, terms & conditions.
- **Dependencies added**: qrcode, @types/qrcode
