# Project Memory

Short, high-signal facts to load first. Details live in ARCHITECTURE.md (section numbers in brackets).
Last updated: 2026-10-03.

## Tech Stack

- **Backend**: Node.js, Express 4, TypeScript (strict), Prisma 5.22, PostgreSQL in Docker container `app-postgres`
- **Frontend**: React 18.3 (the version Chakra UI 2 is built for), Vite 6, Chakra UI 2, TanStack Query 5, React Hook Form + Zod, dnd-kit, i18next
- **Auth**: JWT (8h, no refresh) + bcrypt (12 rounds), live account check on every request
- **UI language**: Arabic-first (RTL, Cairo font), English available

## Coding Conventions

- TypeScript strict in both projects; barrel `index.ts` in every module directory
- Backend modules are plain objects: `export const xService = { async method() {} }`
- Layering: route → controller (thin, `try/catch → next(error)`) → service (rules) → repository (Prisma)
- Errors: throw `AppError` subclasses from `utils/errors.ts`; pass extra payload as `details` (sent as `data`)
- Validation: Zod in `validators/` + `validate()` middleware; frontend uses `@hookform/resolvers/zod`
- API envelope: `{ success, message?, data? }`
- React: named function components; server state with TanStack Query; list filters in the URL
- Errors in the UI: show `err.response.data.message` (inline `Alert` or toast), with a translated fallback
- Comments explain *why*, not *what*

## Rules That Must Not Be Broken

1. **Never delete history** — workers, customers and printers with linked records are kept (workers disabled). FKs to history are `RESTRICT`. [5.4]
2. **Issued invoices are final** — only drafts can be deleted or have amounts changed. [5.2]
3. **Money is Decimal** — compute with `Prisma.Decimal`, round lines and tax to cents; never use JS floats for stored amounts. [5.2]
4. **Numbers are generated under a lock** — always create orders/invoices through the repository `create` (advisory lock). [5.3]
5. **No default passwords** — passwords set by an admin are temporary (`mustChangePassword`). [5.5]
6. **Status transitions** — backend `repairOrderService.ts` and frontend `types/index.ts` maps must stay identical; cancel only before `DELIVERED`. [5.1]
7. **Every UI string in both locales** — `i18n/locales/ar.json` and `en.json`, flat keys like `"workers.deleteTitle"`.
8. **Never commit** `backend/.env` or `backend/backups/` (full data dumps with password hashes).

## Gotchas

- **Windows + Prisma**: `npx prisma generate` fails with `EPERM` while the backend runs (engine DLL locked) — stop the server first.
- **`prisma migrate dev` refuses non-interactive shells** — generate SQL with `prisma migrate diff --from-migrations … --to-schema-datamodel … --shadow-database-url <empty db> --script`, review it, then `prisma migrate deploy`. Back up first (`docker exec app-postgres pg_dump …`). [6.3]
- **`db push` is forbidden** — it created tables without migrations once; use migrations only.
- **i18n counts**: interpolate with `{{n}}`, not `{{count}}` — `count` triggers i18next plural lookup.
- **`Decimal` in JSON**: `prisma/client.ts` overrides `Decimal.prototype.toJSON` to return numbers; the frontend treats amounts as `number`.
- **401 handling** (`services/api.ts`): 401 from `/auth/login` is passed through; other 401 → `/login?session=expired`; 403 `PASSWORD_CHANGE_REQUIRED` → `/change-password`.
- **`authenticate` is async** and sets `req.user` from the database (role included), not from the token.
- **Optional text fields** in validators: always `optionalText` from `validators/common.ts` — a plain `z.string().optional()` stores `''`, which breaks unique columns (Printer.serialNumber) and makes "empty" two different values.
- **Showing a server error**: use `apiErrorMessage(err, t)` from `utils/apiError.ts`, never `err.response.data.message` directly (the API speaks English). Add new server messages to its dictionary and both locales.
- **Admin-only actions must be hidden for workers in the UI too**, not only rejected by the API (a silent 403 looks like a broken button). Check `user.role === Role.ADMIN` like WorkersPage/InvoicesPage.
- **Layout breakpoint**: the fixed sidebar exists only at `lg` (≥ 992px); pages must fit 390px. Wide tables go in `overflowX="auto"`; negative margins must follow MainLayout padding (4 / 6 / 8).
- **Route ids**: always `parseIdParam(req)` from `utils/params.ts` — a bare `parseInt` lets `abc` reach Prisma as `NaN` (500) and turns `12abc` into 12.
- **Express 4 + async middleware**: pass errors with `next(err)`; a thrown error in an async function is not caught.
- **Dev ports**: backend 3001, frontend 5173 (Vite proxies `/api`); `VITE_API_URL` is unused.
- **`TRUST_PROXY=3` on Render is measured, not guessed** (Cloudflare → LB → internal proxy). If the hosting changes, re-measure by temporarily returning `req.ip` and `x-forwarded-for` from `/health`.
- **`trust proxy` is a hop count from `TRUST_PROXY`, never `true`** — `true` trusts any client-sent `X-Forwarded-For` and lets attackers bypass the login rate limit.
- **Rate-limit counters are in memory** — restarting the server clears them; testing repeatedly from one IP can lock you out for 15 minutes (restart to reset).
- **Peer dependencies are enforced on clean installs** (Vercel, Render): a local `node_modules` can hide ERESOLVE conflicts. Before deploying a dependency change, test `npm install` + build in an empty folder. `framer-motion` ≥ 11.18 is required if React is ever moved to 19.
- **Startup fails without a strong `JWT_SECRET`** (≥ 32 chars, not a placeholder).

## Important Modules

### Backend
- `middleware/auth.ts` — `authenticate` (JWT + live user check + forced password change gate), `authorize(...roles)`
- `middleware/errorHandler.ts` — AppError / Zod / Prisma P2002, P2003 → JSON
- `utils/numbering.ts` — `lockNumbering`, `nextNumber`, `NUMBERING_LOCKS`
- `utils/password.ts` — `generateTemporaryPassword`
- `services/invoiceService.ts` — `calcTotals` (Decimal), draft-only rules, status transitions
- `services/repairOrderService.ts` — `STATUS_TRANSITIONS`
- `services/userService.ts`, `customerService.ts` — `getDependencies` + guarded `delete`
- `services/backupService.ts` + `scheduler/backupScheduler.ts` — pg_dump/restore via Docker, cron, retention

### Frontend
- `context/AuthContext.tsx` — `login`, `logout`, `markPasswordChanged`; persists `auth_token` / `auth_user`
- `components/ProtectedRoute.tsx` — auth, forced password change, role guard
- `components/ui/ConfirmDialog.tsx` — accepts rich `body`, optional confirm button (`showConfirm`)
- `components/ChangePasswordForm.tsx` — shared by Settings and `ChangePasswordRequiredPage`
- `components/KanbanBoard.tsx` + `hooks/useKanban.ts` — board, drag rules from `STATUS_TRANSITIONS`

## Frequently Modified Files

- `backend/prisma/schema.prisma` (+ a new folder in `backend/prisma/migrations/`)
- `backend/src/services/*.ts`, `backend/src/repositories/*.ts`, `backend/src/routes/*.ts`
- `frontend/src/pages/WorkersPage.tsx`, `CustomersPage.tsx`, `InvoicesPage.tsx`, `RepairOrdersPage.tsx`, `CreateRepairOrderPage.tsx`
- `frontend/src/types/index.ts`
- `frontend/src/i18n/locales/ar.json`, `en.json`

## Verification Habits

- Type-check: `npx tsc --noEmit -p .` (backend), `npx tsc -b` (frontend).
- Test against a second backend instance (`PORT=3099 BACKUP_AUTO_ENABLED=false npx tsx src/server.ts`) so the user's server is untouched; sign a short-lived admin JWT with the `.env` secret instead of using real passwords.
- Create temporary test data with recognisable names (`zz_…`, `Test …`) and delete it afterwards.
- Playwright is not part of the repo; install it in a scratch folder when a browser check is needed.
