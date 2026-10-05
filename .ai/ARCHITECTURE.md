# Architecture — Printer Repair Management System

Single source of architectural truth for this project (humans and AI agents).
Last full review: 2026-10-03.

---

## 1. Overview

Internal web application for a printer repair shop. Staff register customers and their printers,
open repair orders, move them through a repair workflow on a Kanban board, issue invoices and
manage worker accounts. The UI is Arabic-first (RTL, Cairo font) with an English option.

| Module | What it does |
|---|---|
| Auth | Login, JWT sessions, forced password change for temporary passwords |
| Workers | Admin-only management of user accounts (create, edit, disable, reset password, delete) |
| Customers | Individuals or institutions (with tax ID); search, pagination |
| Printers | Belong to a customer; unique serial number |
| Repair orders | Numbered `PR-YYYY-NNNNNN`; status workflow; Kanban + table views; stats |
| Invoices | Numbered `INV-YYYY-NNNNNN`; items, tax, discount; printable French/Algerian layout (DA) |
| Backups | Admin-only `pg_dump` backups (manual + scheduled), restore with safety backup, retention |

```
 Browser (React SPA, Vite :5173)
        │  /api/*  (Vite dev proxy)
        ▼
 Express API (:3001)  ──►  Prisma Client  ──►  PostgreSQL (Docker container "app-postgres")
        │
        └── node-cron backup scheduler ──► docker exec pg_dump/psql ──► backend/backups/*.sql
```

---

## 2. Tech stack

| Layer | Technology |
|---|---|
| Backend | Node.js ≥ 18, Express 4, TypeScript (strict), Prisma 5.22, PostgreSQL, Zod, JWT (jsonwebtoken), bcrypt (12 rounds), helmet, cors, morgan, node-cron, tsx (dev runner) |
| Frontend | React 18.3, Vite 6, TypeScript (strict), Chakra UI 2, React Router 7, TanStack Query 5, React Hook Form + Zod, Axios, i18next, dnd-kit (Kanban), jsPDF + html2canvas (printing), react-icons (Feather) |

---

## 3. Folder structure

```
app_print/
├── .ai/                       # Project knowledge for humans and AI agents (this file lives here)
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma      # Database schema
│   │   └── migrations/        # Migration history (see §6.3)
│   ├── backups/               # SQL dumps — sensitive, never committed
│   └── src/
│       ├── server.ts          # Entry point: listen + start backup scheduler
│       ├── app.ts             # Express setup: helmet → cors → morgan → json → /api routes → errorHandler
│       ├── config/            # index.ts (env, JWT secret check), backup.ts (backup settings)
│       ├── routes/            # One router per resource, mounted under /api
│       ├── middleware/        # authenticate, authorize, validate, errorHandler
│       ├── validators/        # Zod request schemas
│       ├── controllers/       # Thin HTTP handlers (try/catch → next(error))
│       ├── services/          # Business rules
│       ├── repositories/      # Prisma queries
│       ├── scheduler/         # backupScheduler.ts (node-cron)
│       ├── prisma/            # client.ts (singleton + Decimal JSON), seed.ts, seed/*
│       ├── types/             # Enums and input types
│       └── utils/             # errors.ts, numbering.ts, password.ts
├── frontend/
│   └── src/
│       ├── main.tsx, App.tsx  # Providers: Chakra → TanStack Query → Auth → Router
│       ├── routes/            # Router config + guards
│       ├── layouts/           # MainLayout (sidebar + content)
│       ├── pages/             # One component per screen
│       ├── components/        # Feature components; ui/ (shared primitives); table/ (DataTable)
│       ├── context/, hooks/   # AuthContext, useAuth, useKanban, useRepairOrdersView
│       ├── services/          # Axios instance + one service per resource
│       ├── i18n/              # i18next setup, locales/ar.json, locales/en.json
│       ├── theme/             # Chakra theme (brand colors, RTL/LTR fonts)
│       ├── types/             # Shared types, status enums, STATUS_TRANSITIONS
│       └── utils/             # Token helpers
└── README.md
```

Conventions: barrel `index.ts` per directory; modules are plain objects (`export const xService = { ... }`),
no DI framework; React components are named function exports.

---

## 4. Backend

### 4.1 Request pipeline

```
Request
 → helmet, cors(CORS_ORIGIN), morgan, express.json
 → /api/<resource> router
 → authenticate          (JWT + live account check, see 4.2)
 → authorize(...roles)   (role gate)
 → validate(zodSchema)   (replaces req.body with parsed data; 400 on failure)
 → controller → service → repository → Prisma → PostgreSQL
 → JSON { success, message?, data? }
 errors → errorHandler (see 4.4)
```

### 4.2 Authentication

- `POST /api/auth/login` verifies bcrypt hash; inactive accounts are refused.
  Returns `{ token, user }`; `user.mustChangePassword` tells the client to force a password change.
- **Rate limiting** (`middleware/rateLimit.ts`, express-rate-limit, in-memory, 15-minute window, only failed
  responses count): login 10 failures per username (from any address) and 20 per IP; change-password 5 failures per user.
  Over the limit → 429 `{ data: { code: "TOO_MANY_ATTEMPTS" } }`, even for a correct password.
  `req.ip` comes from `TRUST_PROXY` hops (never `true`). On Render the chain is Cloudflare → Render load balancer →
  Render internal proxy, so `TRUST_PROXY=3` yields the address Cloudflare recorded: the real client for direct
  requests, Vercel's egress address for requests through the Vercel rewrite — neither can be spoofed. Because
  Vercel passes a client-supplied `X-Forwarded-For` through, the client's own IP is not trustworthy on that path;
  that is why the per-account limit is keyed by username only.
- JWT (HS256) payload `{ userId, role, username }`, lifetime `JWT_EXPIRES_IN` (default 8h), no refresh tokens.
- **`JWT_SECRET` is mandatory**: the server refuses to start if it is missing, shorter than 32 characters,
  or a known published placeholder (`config/index.ts`).
- `authenticate` re-reads the user from the database on **every request**:
  - deleted or disabled account → 401 immediately (no waiting for token expiry);
  - role is taken from the database, so role changes apply immediately;
  - if `mustChangePassword` is set, every endpoint except `GET /api/auth/me` and
    `PUT /api/auth/change-password` returns **403 `{ data: { code: "PASSWORD_CHANGE_REQUIRED" } }`**.

### 4.3 Authorization matrix

| Resource | Read | Create | Update | Delete |
|---|---|---|---|---|
| Users (`/users`) | ADMIN | ADMIN | ADMIN | ADMIN |
| Customers | all | ADMIN, WORKER ¹ | ADMIN | ADMIN |
| Printers | all | ADMIN, WORKER | ADMIN, WORKER | ADMIN |
| Repair orders | all | all | ADMIN, WORKER | ADMIN |
| Invoices | all | ADMIN | ADMIN | ADMIN |
| Backups | ADMIN | ADMIN | — | ADMIN |

¹ Workers create customers from the repair-order wizard; editing and deleting stay admin-only.
"all" = any authenticated, active user who has no pending password change.

### 4.4 Error handling

Custom errors in `utils/errors.ts` (`AppError` with `statusCode` and optional `details`):
`BadRequestError` 400, `UnauthorizedError` 401, `ForbiddenError` 403, `NotFoundError` 404, `ConflictError` 409.

`errorHandler` maps:

| Error | Response |
|---|---|
| `AppError` | its status, `message`, and `data: details` when present |
| `ZodError` | 400 with joined messages |
| Prisma `P2002` (unique violation) | 409 "A record with the same unique value already exists" |
| Prisma `P2003` (FK restrict) | 409 "This record is linked to other records and cannot be deleted" |
| anything else | 500 (message hidden in production) |

Route ids are parsed strictly with `utils/params.ts` `parseIdParam` (`abc`, `12abc`, `0`, `-1` → 400 "Invalid id").
Unknown paths under `/api` return JSON 404 `{ success: false, message: "Endpoint not found" }`.

---

## 5. Business rules

### 5.1 Repair order workflow

The transition map exists **twice and must stay identical**:
`backend/src/services/repairOrderService.ts` and `frontend/src/types/index.ts` (`STATUS_TRANSITIONS`).

```
RECEIVED → DIAGNOSIS → WAITING_CUSTOMER_APPROVAL → REPAIRING ⇄ WAITING_FOR_PARTS
DIAGNOSIS → RECEIVED                                REPAIRING → TESTING
TESTING → RETURNED_FOR_REWORK → REPAIRING           TESTING → READY_FOR_PICKUP
READY_FOR_PICKUP → DELIVERED → ARCHIVED

CANCELLED is reachable from every status before DELIVERED.
DELIVERED, ARCHIVED and CANCELLED never go back to work; CANCELLED and ARCHIVED are final.
```

Status changes in the UI happen by drag-and-drop on the Kanban board, which only offers allowed targets.

### 5.2 Invoices

- Lifecycle: `DRAFT → SENT → PAID | OVERDUE | CANCELLED`, `OVERDUE → PAID | CANCELLED`; `PAID`/`CANCELLED` final.
- **Only drafts can be deleted** or have items, tax rate or discount changed. An issued invoice is final:
  only status, notes, terms and due date can change, and it is cancelled instead of deleted.
  This guarantees an issued invoice number never disappears or gets reused.
- Totals are computed on the server with exact decimal arithmetic (`Prisma.Decimal`):
  each line `round2(qty × unitPrice)`, `subtotal = Σ lines`, `tax = round2(subtotal × rate / 100)`,
  `total = max(0, subtotal + tax − discount)`, rounding ROUND_HALF_UP.
  The frontend preview (`InvoicesPage.tsx`) mirrors this formula; the server value is authoritative.
- Input amounts must have at most 2 decimal places (Zod).
- Status changes are admin-only; the details page offers only the allowed next statuses
  (`INVOICE_STATUS_TRANSITIONS` in `frontend/src/types/index.ts`, kept in sync with `VALID_TRANSITIONS`).

### 5.3 Document numbering

`PR-YYYY-NNNNNN` and `INV-YYYY-NNNNNN`, sequence restarting each year.
Generation and insert run in one transaction holding a PostgreSQL advisory lock
(`pg_advisory_xact_lock`, keys in `utils/numbering.ts`), so concurrent creations never collide and
leave no gaps.

### 5.4 Deletion policy — history is never destroyed

| Entity | Rule |
|---|---|
| Worker | Deletable only with **no linked records at all** (repair orders, invoices, backups, backup logs — past or present). Otherwise the UI offers "Disable worker" instead. Admins cannot be deleted. |
| Customer | Deletable only with no repair orders and no invoices; their printers are deleted with them. |
| Printer | Not deletable once it has repair orders. |
| Invoice | Drafts only (5.2). |

Enforced in three layers: `GET /:id/dependencies` lets the UI show the right dialog; services return
409 with counts (`code: "HAS_HISTORY"`); database foreign keys use `ON DELETE RESTRICT` as a last guard.

### 5.5 Accounts and passwords

- No default or shared passwords anywhere.
- Admin creates an account, sets another user's password, or resets it → `mustChangePassword = true`.
- Reset generates a random 10-character temporary password (no look-alike characters), returned once
  and shown once in the UI with a copy button.
- The user must pick a new password (different from the current one) before using the system;
  enforced by the server (4.2) and the frontend route guard.
- An admin cannot disable their own account (it would lock them out instantly).
- Seed passwords come from `SEED_ADMIN_PASSWORD` / `SEED_WORKER_PASSWORD`, or are generated and printed once.

---

## 6. Database

### 6.1 Models (`backend/prisma/schema.prisma`)

| Model | Key fields | Notes |
|---|---|---|
| User | username (unique), passwordHash, role `ADMIN`/`WORKER`, isActive, mustChangePassword | |
| Customer | fullName, phone (unique), secondaryPhone, city, address, notes, isInstitution, taxId | |
| Printer | customerId, brand, model, serialNumber (unique, optional), printerType, color | |
| RepairOrder | orderNumber (unique), customerId, printerId, status, receivedAt, createdBy, customerProblem, technicianNotes, diagnosis, partsReplaced, notes | index (status, receivedAt) |
| Invoice | invoiceNumber (unique), customerId, issueDate, dueDate, status, subtotal, taxRate, taxAmount, discount, total, notes, terms, createdBy | money `DECIMAL(12,2)`, taxRate `DECIMAL(5,2)` |
| InvoiceItem | invoiceId, description, quantity, unitPrice, total, repairOrderId (no FK) | money `DECIMAL(12,2)` |
| Backup | backupId (unique), type `MANUAL`/`SAFETY`, status, filePath, fileSize, checksum (SHA-256), createdBy | scheduled backups are stored as `MANUAL` with notes "Automatic backup" |
| BackupLog | backupId, action, userId, result, details | |

Statuses and roles are stored as strings; allowed values are enforced by Zod and the services.
Optional free-text columns hold `NULL` when empty, never `''` (`validators/common.ts` `optionalText`); this keeps
the unique `Printer.serialNumber` usable for any number of printers without a serial.
The API serialises `Decimal` values as JSON numbers (`prisma/client.ts`).

### 6.2 Relations and delete behaviour

```
Customer 1─* Printer        ON DELETE CASCADE   (printers go with their customer)
Customer 1─* RepairOrder    ON DELETE RESTRICT
Printer  1─* RepairOrder    ON DELETE RESTRICT
Customer 1─* Invoice        ON DELETE RESTRICT
Invoice  1─* InvoiceItem    ON DELETE CASCADE
User     1─* RepairOrder / Invoice / Backup (createdBy), BackupLog (userId)   ON DELETE RESTRICT
```

### 6.3 Migrations

- Migration `20261003100000_baseline_sync_existing_schema` records tables that had been created with
  `db push` (Invoice, Backup, BackupLog, Customer.isInstitution/taxId). It was marked as applied on the
  existing database; on a fresh database it runs normally.
- `prisma migrate dev` refuses to run in a non-interactive shell. To create a migration non-interactively:
  `prisma migrate diff --from-migrations prisma/migrations --to-schema-datamodel prisma/schema.prisma
  --shadow-database-url <url-to-empty-db> --script > prisma/migrations/<timestamp>_<name>/migration.sql`,
  review it, then `prisma migrate deploy`.
- **Windows:** `prisma generate` fails with `EPERM` while the backend is running (the query engine DLL is
  locked). Stop the server, generate, restart.
- Take a backup before any migration that changes existing columns.

---

## 7. API reference

Base path `/api`. Response envelope `{ success: boolean, message?: string, data?: T }`.
`GET /health` and `GET /api/health` (reachable through the Vercel rewrite) return `{ status, timestamp }`.

| Method & path | Roles | Notes |
|---|---|---|
| `POST /auth/login` | public | returns `{ token, user }` |
| `GET /auth/me` | authenticated | allowed during forced password change |
| `PUT /auth/change-password` | authenticated | `{ currentPassword, newPassword }`; clears `mustChangePassword` |
| `GET /users` | ADMIN | `q, page, limit, sortBy, sortOrder` |
| `GET /users/:id` | ADMIN | |
| `GET /users/:id/dependencies` | ADMIN | counts of linked records, `canDelete`, `isActive`, `isAdmin` |
| `POST /users` | ADMIN | new account must change password |
| `PUT /users/:id` | ADMIN | |
| `PATCH /users/:id/toggle-active` | ADMIN | cannot disable self |
| `POST /users/:id/reset-password` | ADMIN | returns `{ temporaryPassword }` once |
| `DELETE /users/:id` | ADMIN | 409 `HAS_HISTORY` if any linked record |
| `GET /customers`, `GET /customers/search?q=` | all | list (paginated) / top 10 |
| `GET /customers/:id` | all | |
| `GET /customers/:id/dependencies` | ADMIN | |
| `POST /customers` | ADMIN, WORKER | |
| `PUT /customers/:id`, `DELETE /customers/:id` | ADMIN | delete: 409 `HAS_HISTORY` |
| `GET /printers`, `GET /printers/search`, `GET /printers/:id` | all | |
| `POST /printers`, `PUT /printers/:id` | ADMIN, WORKER | |
| `DELETE /printers/:id` | ADMIN | 409 if it has repair orders |
| `GET /repair-orders` | all | filtered, paginated list |
| `GET /repair-orders/kanban` | all | per-status columns (archived excluded), limit ≤ 200 |
| `GET /repair-orders/stats` | all | dashboard counters |
| `GET /repair-orders/:id` | all | |
| `POST /repair-orders` | all | number generated server-side |
| `PUT /repair-orders/:id` | ADMIN, WORKER | status changes validated against 5.1 |
| `DELETE /repair-orders/:id` | ADMIN | |
| `GET /invoices`, `GET /invoices/:id` | all | |
| `POST /invoices` | ADMIN | totals computed server-side |
| `PUT /invoices/:id` | ADMIN | amounts only while DRAFT |
| `DELETE /invoices/:id` | ADMIN | DRAFT only |
| `GET /backups/feature` | ADMIN | `{ enabled }` — whether the backup feature is on (§8) |
| `GET /backups`, `GET /backups/:id`, `GET /backups/logs`, `GET /backups/scheduler` | ADMIN | 404 when the feature is off |
| `POST /backups` | ADMIN | manual backup |
| `GET /backups/:backupId/download` | ADMIN | |
| `POST /backups/:backupId/restore` | ADMIN | see §8 |
| `DELETE /backups/:id` | ADMIN | |

---

## 8. Backups

- **Off by default** (`BACKUP_FEATURE_ENABLED=false`): every `/api/backups` route except `GET /backups/feature`
  returns 404, the scheduler does not start, and the Settings page hides the section.
  The hosted deployment (Neon) relies on the provider's own backups / point-in-time restore.
  Set `BACKUP_FEATURE_ENABLED=true` only where the database runs in the local Docker container.
- `backupService` shells out to the PostgreSQL Docker container (`POSTGRES_CONTAINER`, default `app-postgres`):
  `docker exec … pg_dump --clean --if-exists` to `backend/backups/backup_<timestamp>_<id>.sql`, with a SHA-256 checksum.
- **Restore**: backup must be `COMPLETED`, file present and checksum matching; a `SAFETY` backup of the
  current database is taken first, then the dump is piped into `psql`. Every step is written to `BackupLog`.
- **Scheduler** (`scheduler/backupScheduler.ts`): when `BACKUP_AUTO_ENABLED=true`, node-cron runs a backup
  daily / weekly (Sunday) / monthly (1st) at `BACKUP_AUTO_TIME`, then applies retention
  (`BACKUP_RETENTION_COUNT`, default 30).
- Dumps contain all customer data and password hashes: `backend/backups/` is git-ignored and must stay private.

---

## 9. Frontend

### 9.1 Providers and routing

`App.tsx`: `ChakraProvider` → `QueryClientProvider` (retry 1) → `AuthProvider` → `RouterProvider`.

| Route | Guard | Page |
|---|---|---|
| `/login` | public | LoginPage |
| `/change-password` | authenticated | ChangePasswordRequiredPage (outside the main layout) |
| `/unauthorized`, `*` | public | UnauthorizedPage, NotFoundPage |
| `/dashboard` | ProtectedRoute | DashboardPage |
| `/workers` | ProtectedRoute ADMIN | WorkersPage |
| `/customers`, `/customers/:id` | ProtectedRoute | CustomersPage, CustomerDetailsPage |
| `/printers`, `/printers/:id` | ProtectedRoute | PrintersPage, PrinterDetailsPage |
| `/repair-orders`, `/repair-orders/create` (`/new`), `/repair-orders/:id` | ProtectedRoute | RepairOrdersPage, CreateRepairOrderPage, RepairOrderDetailsPage |
| `/invoices`, `/invoices/:id` | ProtectedRoute | InvoicesPage, InvoiceDetailsPage |
| `/settings` | ProtectedRoute | SettingsPage (change password; backups section for ADMIN when enabled) |

Layout: from `lg` (≥ 992px) a fixed 260px sidebar; below it a sticky top bar whose menu button opens the same
navigation in a drawer that closes on navigation. Content padding 4 / 6 / 8 (base / md / lg).

`ProtectedRoute`: not authenticated → `/login`; `user.mustChangePassword` → `/change-password`;
role not allowed → `/unauthorized`.

### 9.2 State and data

- Server state: TanStack Query (`useQuery` / `useMutation`, cache invalidation by query key).
- Auth state: `AuthContext` — token in `localStorage.auth_token`, user in `localStorage.auth_user`;
  `login`, `logout`, `markPasswordChanged`.
- URL holds list filters, sorting and pagination (`useSearchParams`).
- Kanban: `useKanban` loads per-column pages; `KanbanBoard` uses dnd-kit and `STATUS_TRANSITIONS`
  to decide valid drop targets.

### 9.3 HTTP layer (`services/api.ts`)

Axios instance with base URL `/api` and `Authorization: Bearer <token>`. Response interceptor:

| Response | Behaviour |
|---|---|
| 401 from `/auth/login` | passed through — the login page shows "invalid credentials" (no reload) |
| any other 401 | clear token and stored user, redirect to `/login?session=expired` (info message shown) |
| 403 `PASSWORD_CHANGE_REQUIRED` | mark stored user, redirect to `/change-password` |

Error messages from the API are English; screens show them through `utils/apiError.ts` `apiErrorMessage(err, t)`,
which maps known messages (and "Invalid status transition: A -> B") to the interface language and falls back to
the original text for unknown ones.

### 9.4 Notable components

| Component | Role |
|---|---|
| `KanbanBoard`, `BoardStats`, `TableView`, `ViewToggle`, `OrderDrawer`, `RepairOrderEditModal` | Repair-order board, table and detail editing |
| `PrinterSearchStep`, `PrinterForm` | Steps of the repair-order creation wizard |
| `CustomerFormModal`, `UserFormModal` | Create/edit forms |
| `ChangePasswordForm` | Shared by Settings and the forced change page; show/hide toggle per field |
| `BackupSection` | Backup list, create, restore, download, logs |
| `ui/*` | `ConfirmDialog` (rich body, optional confirm button), `HistoryCounts`, `PageHeader`, `Section`, states, `Pagination`, `StatusBadge`… |
| `table/DataTable` | Sortable, paginated table |

### 9.5 Internationalization and styling

- i18next with flat keys (`"workers.deleteTitle"`); default and fallback language Arabic; choice stored in
  `localStorage.app_lang`. Changing language sets `<html dir>` (rtl/ltr) and `lang`.
- Chakra theme built per direction: Cairo font for RTL, system font for LTR; `brand` color palette.
- Money is displayed with `toLocaleString("fr-DZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })` + "DA".

---

## 10. Configuration

### Backend (`backend/.env`, template in `.env.example`)

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | 3001 | API port |
| `NODE_ENV` | development | hides error details in production |
| `DATABASE_URL` | — | PostgreSQL connection string. Neon: use the **direct** (non-pooler) string and add `connect_timeout=15` for cold starts, e.g. `…neon.tech/db?sslmode=require&connect_timeout=15` |
| `JWT_SECRET` | **required** | ≥ 32 random chars; startup fails otherwise |
| `JWT_EXPIRES_IN` | 8h | token lifetime |
| `CORS_ORIGIN` | http://localhost:5173 | allowed browser origin |
| `TRUST_PROXY` | (off) | number of reverse proxies in front of the API; **3 on Render** (see §4.2) |
| `BACKUP_FEATURE_ENABLED` | false | enable the whole backup feature (local Docker database only) |
| `BACKUP_AUTO_ENABLED` | false | enable scheduled backups (requires the feature) |
| `BACKUP_AUTO_FREQUENCY` | daily | daily / weekly / monthly |
| `BACKUP_AUTO_TIME` | 02:00 | HH:MM |
| `BACKUP_RETENTION_COUNT` | 30 | backups kept |
| `POSTGRES_CONTAINER`, `POSTGRES_USER`, `POSTGRES_DB` | app-postgres, postgres, app_print | used by backup commands |
| `SEED_ADMIN_PASSWORD`, `SEED_WORKER_PASSWORD` | random | initial seed passwords |

### Frontend

The Vite dev server proxies `/api` to `http://localhost:3001` (`vite.config.ts`); `VITE_API_URL` is not used.

### Scripts

| Where | Command | Purpose |
|---|---|---|
| backend | `npm run dev` | tsx watch |
| backend | `npm run build` / `npm start` | compile to `dist/` / run compiled |
| backend | `npm run seed` | demo data (prints generated passwords) |
| backend | `npx prisma migrate deploy` / `npx prisma generate` | apply migrations / regenerate client |
| frontend | `npm run dev` / `npm run build` | Vite dev server / type-check + production build |

### Running

- **Development:** start the PostgreSQL container, then `backend: npm run dev` (port 3001) and
  `frontend: npm run dev` (port 5173, proxies `/api`).
- **Production build:** backend `npm run build && npm start`; frontend `npm run build` produces static files in
  `frontend/dist/` to serve with any static server (the `/api` proxy must then be provided by that server).
  There is no Dockerfile or CI/CD configuration for the application itself.
- **Hosted (Vercel + Render + Neon):** steps in README "Deployment". `frontend/vercel.json` forwards `/api/*` to the
  Render service (same origin for the browser, no CORS), falls back to `index.html` for client routes, caches
  `/assets/*` immutably and adds `nosniff`, `X-Frame-Options: DENY` and a referrer policy. Render service:
  `https://printer-repair-0k8w.onrender.com` (Frankfurt); Neon project `printer-repair` (Frankfurt).

---

## 11. Known limitations

- Rate-limit counters are in memory: they reset on restart and are not shared between several API instances.
- No automated test suite; changes are verified with ad-hoc API and browser scripts.
- No refresh tokens; sessions last `JWT_EXPIRES_IN`.
- The repair order records who created it (`createdBy`) but not the assigned technician.
- `InvoiceItem.repairOrderId` has no foreign key.
- Status transition maps are duplicated between backend and frontend (5.1).
- Backups require the database to run in the Docker container named in `POSTGRES_CONTAINER`.
- No structured file logging; the server logs to the console only. No audit log of user actions
  (only backup operations are logged, in `BackupLog`).
- No "forgot password" flow: an admin must reset the password.
- No logout endpoint: logout only clears the token on the client; the token stays valid until expiry
  (but is refused at once if the account is disabled or deleted).
- Scheduled backups are recorded with type `MANUAL` (distinguishable only by their notes).
- `multer` (and `@types/multer`) is still installed although file uploads were removed in July.
