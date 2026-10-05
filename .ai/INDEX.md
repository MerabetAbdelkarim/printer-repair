# Project Index

Where every source file is and what it does. Last updated: 2026-10-03.
Barrel `index.ts` files only re-export their directory and are omitted unless noted.

---

## Backend (`backend/`)

### Entry, config, schema

| File | Purpose |
|---|---|
| `src/server.ts` | Starts the HTTP server and the backup scheduler; exits on unhandled errors |
| `src/app.ts` | Express app: helmet, cors, morgan, JSON body, `/api` routes, `/health`, `errorHandler` |
| `src/config/index.ts` | Loads `.env`; `config` object; refuses to start without a strong `JWT_SECRET` |
| `src/config/backup.ts` | Backup settings (`featureEnabled`, directory, Docker container, DB user/name, schedule, retention) |
| `prisma/schema.prisma` | Data model (User, Customer, Printer, RepairOrder, Invoice, InvoiceItem, Backup, BackupLog) |
| `prisma/migrations/` | Migration history — see ARCHITECTURE.md §6.3 |
| `.env.example` | Environment template with instructions for generating `JWT_SECRET` |

### Routes (`src/routes/`) — mounted under `/api` by `index.ts`

| File | Base path | Notes |
|---|---|---|
| `authRoutes.ts` | `/auth` | login (public), me, change-password |
| `userRoutes.ts` | `/users` | ADMIN only; `/:id/dependencies`, toggle-active, reset-password |
| `customerRoutes.ts` | `/customers` | search, list, `/:id/dependencies` (ADMIN); create ADMIN+WORKER |
| `printerRoutes.ts` | `/printers` | search, list; create/update ADMIN+WORKER |
| `repairOrderRoutes.ts` | `/repair-orders` | list, `/kanban`, `/stats`, CRUD |
| `invoiceRoutes.ts` | `/invoices` | list, CRUD (write ADMIN) |
| `backupRoutes.ts` | `/backups` | ADMIN only; `/feature` always, everything else 404 unless `BACKUP_FEATURE_ENABLED` |

### Middleware (`src/middleware/`)

| File | Exports | Purpose |
|---|---|---|
| `auth.ts` | `authenticate`, `authorize` | JWT check + live user lookup (active, role, forced password change gate); role gate |
| `rateLimit.ts` | `loginPerIpLimiter`, `loginPerAccountLimiter`, `changePasswordLimiter` | Failed-attempt limits (429 `TOO_MANY_ATTEMPTS`) |
| `validate.ts` | `validate(schema)` | Parse `req.body` with Zod; 400 on failure |
| `errorHandler.ts` | `errorHandler` | AppError / ZodError / Prisma P2002, P2003 → JSON response |

### Validators (`src/validators/`)

| File | Schemas |
|---|---|
| `auth.ts` | `loginSchema`, `changePasswordSchema` |
| `user.ts` | `createUserSchema`, `updateUserSchema` |
| `customer.ts` | `createCustomerSchema`, `updateCustomerSchema` |
| `printer.ts` | `createPrinterSchema`, `updatePrinterSchema` |
| `repairOrder.ts` | `createRepairOrderSchema`, `updateRepairOrderSchema` |
| `common.ts` | `optionalText` — trimmed optional text, empty → `null` (use for every optional free-text field) |
| `invoiceValidator.ts` | `createInvoiceSchema`, `updateInvoiceSchema` (amounts ≤ 2 decimals) |

### Controllers (`src/controllers/`) — thin HTTP handlers

`authController`, `userController` (incl. `getDependencies`), `customerController` (incl. `getDependencies`),
`printerController`, `repairOrderController`, `invoiceController`, `backupController`.

### Services (`src/services/`) — business rules

| File | Key responsibilities |
|---|---|
| `authService.ts` | Login, change password (must differ; clears `mustChangePassword`), `hashPassword` |
| `userService.ts` | CRUD, `getDependencies`, history-safe delete, self-disable guard, temporary-password reset |
| `customerService.ts` | CRUD, unique phone, `getDependencies`, history-safe delete, search |
| `printerService.ts` | CRUD, delete blocked when the printer has repair orders |
| `repairOrderService.ts` | `STATUS_TRANSITIONS` (keep in sync with frontend), create, update with transition check, stats |
| `invoiceService.ts` | `calcTotals` (Decimal), invoice status transitions, draft-only edits and deletes |
| `backupService.ts` | `pg_dump` / restore via `docker exec`, SHA-256 checksum, safety backup, retention, logs |

### Repositories (`src/repositories/`) — Prisma queries

| File | Notes |
|---|---|
| `userRepository.ts` | `userSelect` excludes `passwordHash`; `countDependencies` |
| `customerRepository.ts` | Pagination, search, `_count`; `countDependencies` |
| `printerRepository.ts` | Search, `countRepairOrders` |
| `repairOrderRepository.ts` | List, Kanban columns, stats; `create` generates the number under an advisory lock |
| `invoiceRepository.ts` | `create` generates the number under an advisory lock; `update` replaces items atomically |
| `backupRepository.ts` | Backup records and `BackupLog` events |

`repositories/index.ts` re-exports user, customer, repairOrder and printer repositories; invoice and backup
repositories are imported directly from their files.

### Other backend files

| File | Purpose |
|---|---|
| `src/scheduler/backupScheduler.ts` | `startAutoBackup()` — node-cron job (daily/weekly/monthly) + retention |
| `src/prisma/client.ts` | Prisma client singleton; `Decimal.prototype.toJSON` returns numbers |
| `src/prisma/createAdmin.ts` | `npm run create-admin`: first ADMIN on an empty database, temporary password printed once; no-op if the user exists |
| `src/prisma/seed.ts` + `seed/*.ts` | Demo data: users (random or env passwords, printed once), customers, printers, repair orders |
| `src/types/index.ts` | `Role`, `InvoiceStatus`, `JwtPayload`, `AuthenticatedRequest`, input and filter types |
| `src/utils/errors.ts` | `AppError` (with `details`), BadRequest, Unauthorized, Forbidden, NotFound, Conflict |
| `src/utils/numbering.ts` | `lockNumbering`, `nextNumber`, `NUMBERING_LOCKS` |
| `src/utils/params.ts` | `parseIdParam` — strict positive-integer route ids (400 otherwise) |
| `src/utils/password.ts` | `generateTemporaryPassword` (no look-alike characters) |

---

## Frontend (`frontend/src/`)

### Entry, routing, state

| File | Purpose |
|---|---|
| `main.tsx` | React entry; loads i18n |
| `App.tsx` | Providers: Chakra → TanStack Query → Auth → Router |
| `routes/index.tsx` | Router config (see ARCHITECTURE.md §9.1) |
| `components/ProtectedRoute.tsx` | Auth guard, forced password change redirect, role check |
| `context/AuthContext.tsx` | `login`, `logout`, `markPasswordChanged`; persists `auth_token`, `auth_user` |
| `hooks/useAuth.ts` | Auth context hook |
| `hooks/useKanban.ts` | Kanban data: per-status columns, load more, filters |
| `hooks/useRepairOrdersView.ts` | Shared filters/state for board and table views |
| `layouts/MainLayout.tsx` | App shell: fixed sidebar on ≥ lg; top bar + drawer below |

### Pages (`pages/`)

| File | Screen |
|---|---|
| `LoginPage.tsx` | Login; translated errors; session-expired notice |
| `ChangePasswordRequiredPage.tsx` | Forced password change after a temporary password |
| `DashboardPage.tsx` | Overview and stats |
| `WorkersPage.tsx` | Workers (ADMIN): history-aware delete/disable dialog, reset with one-time temporary password |
| `CustomersPage.tsx`, `CustomerDetailsPage.tsx` | Customer list (history-aware delete) and details |
| `PrintersPage.tsx`, `PrinterDetailsPage.tsx` | Printer list and details with repair history |
| `RepairOrdersPage.tsx` | Kanban / table views of repair orders |
| `CreateRepairOrderPage.tsx` | Wizard: customer (search or quick create) → printer → review |
| `RepairOrderDetailsPage.tsx` | Order details and printable receipt |
| `InvoicesPage.tsx` | Invoice list, creation modal with live totals, draft-only delete |
| `InvoiceDetailsPage.tsx` | Printable invoice (French, DA, amount in words), status change, PDF |
| `SettingsPage.tsx` | Change password; backups section for ADMIN when the feature is enabled |
| `NotFoundPage.tsx`, `UnauthorizedPage.tsx` | 404 / 403 |

### Components (`components/`)

| File | Purpose |
|---|---|
| `Sidebar.tsx` | `SidebarContent` (navigation, user, language, color mode), `Sidebar` (fixed, ≥ lg), `MobileTopBar` (menu button) |
| `KanbanBoard.tsx` | Drag-and-drop board (dnd-kit); valid drops from `STATUS_TRANSITIONS` |
| `BoardStats.tsx` | Counters above the board |
| `TableView.tsx`, `ViewToggle.tsx` | Table view of orders; board/table switch (remembered) |
| `OrderDrawer.tsx`, `RepairOrderEditModal.tsx` | Order quick view and edit |
| `PrinterSearchStep.tsx`, `PrinterForm.tsx` | Printer step of the order wizard |
| `CustomerFormModal.tsx`, `UserFormModal.tsx` | Create/edit forms |
| `ChangePasswordForm.tsx` | Shared password form with show/hide toggles |
| `BackupSection.tsx` | Backup list, create, download, restore, logs |
| `table/DataTable.tsx` | Sortable, paginated table |
| `ui/ConfirmDialog.tsx` | Confirmation dialog (rich body, optional confirm button) |
| `ui/HistoryCounts.tsx` | List of non-zero linked-record counts (delete dialogs) |
| `ui/*` (others) | `PageHeader`, `Section`, `FormSection`, `InfoRow`, `StatusBadge`, `SearchInput`, `Pagination`, `BackButton`, `EmptyState`, `ErrorState`, `LoadingState` |

### Services (`services/`) — API clients

| File | Purpose |
|---|---|
| `api.ts` | Axios instance (`/api`, bearer token); 401 and `PASSWORD_CHANGE_REQUIRED` handling |
| `authService.ts` | login, me, changePassword |
| `userService.ts` | users CRUD, `getDependencies`, toggleActive, `resetPassword` → `{ temporaryPassword }` |
| `customerService.ts` | customers CRUD, search, `getDependencies` |
| `printerService.ts`, `repairOrderService.ts`, `invoiceService.ts`, `backupService.ts` | Resource API calls |

### Types, i18n, theme, utils

| File | Purpose |
|---|---|
| `types/index.ts` | Shared types; `RepairOrderStatus`, `STATUS_TRANSITIONS` (keep in sync with backend), `STATUS_ORDER`, dependency types |
| `i18n/index.ts` | i18next init; Arabic default; sets `<html dir/lang>` |
| `i18n/locales/ar.json`, `en.json` | Translations (flat keys; add every key to both) |
| `theme/index.ts` | Chakra theme per direction (Cairo font for RTL), `brand` palette |
| `utils/index.ts` | `getToken`, `setToken`, `removeToken`, `isAuthenticated` (checks `exp`) |
| `utils/apiError.ts` | `apiErrorMessage(err, t)` — server error message in the interface language (dictionary of known messages, transition pattern, network/429) |

---

## Root

| File | Purpose |
|---|---|
| `README.md` | Setup, run and deployment instructions; links to `.ai/ARCHITECTURE.md` |
| `frontend/vercel.json` | Vercel build settings, `/api` rewrite to Render, SPA fallback, cache and security headers |
| `.gitignore` | Ignored files (secrets, dumps, builds, logs) |
| `.gitattributes` | LF line endings for all text files |
| `.ai/` | Project documentation (this folder) |
