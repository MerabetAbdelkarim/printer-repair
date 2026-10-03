# Engineering Decisions

## 2026-07-03 — TypeScript strict mode
- **Decision**: Enable TypeScript strict mode in both backend and frontend.
- **Reason**: Catch type errors at compile time and improve code quality.
- **Impact**: Stricter type checking requires explicit type annotations and handling of null/undefined.

## 2026-07-03 — Barrel export pattern
- **Decision**: Use `index.ts` barrel files for every module directory (controllers, services, repositories, etc.).
- **Reason**: Clean imports with fewer path segments; consumers import from the directory level.
- **Impact**: All consumers import from directory index rather than individual files.

## 2026-07-03 — Controller → Service → Repository layering
- **Decision**: Strict 3-layer backend architecture (Controller → Service → Repository).
- **Reason**: Separation of concerns; controllers handle HTTP, services handle business logic, repositories handle data access.
- **Impact**: Clear dependency direction; each layer only depends on the layer below it.

## 2026-07-03 — Functional modules instead of classes
- **Decision**: Export plain objects of arrow functions instead of classes.
- **Reason**: Simpler, no dependency injection framework needed, easier to test.
- **Impact**: Direct imports between layers; no IoC container.

## 2026-07-03 — JWT-only authentication (no refresh tokens)
- **Decision**: Use short-lived JWTs without refresh token mechanism.
- **Reason**: Simpler implementation for an internal tool with limited user base.
- **Impact**: Users must re-login after token expiry; no server-side session state.

## 2026-07-03 — Hard deletes (no soft delete)
- **Decision**: Permanently delete records from the database.
- **Reason**: No business requirement for data recovery; simpler queries.
- **Impact**: Deleted data cannot be recovered.
- **Status**: Amended on 2026-10-03 — deletes remain hard, but records with history can no longer be deleted (see "Never destroy history").

## 2026-07-03 — Zod for both frontend and backend validation
- **Decision**: Use Zod schemas for validation on both server and client.
- **Reason**: Shared validation patterns; TypeScript type inference from schemas.
- **Impact**: Validation logic pattern is consistent across the stack.

## 2026-07-03 — Arabic-first i18n approach
- **Decision**: Default language is Arabic; RTL layout as default; Cairo font for Arabic script.
- **Reason**: Primary users are Arabic-speaking technicians.
- **Impact**: All new UI text must be added to both locale files; direction changes based on language.

## 2026-07-03 — localStorage for auth persistence
- **Decision**: Store JWT token and user data in localStorage.
- **Reason**: Simplest persistence mechanism; survives page refresh.
- **Impact**: Token is accessible to any JavaScript on the same origin (XSS risk noted but acceptable for internal tool).

## 2026-07-03 — Vite proxy instead of CORS for development
- **Decision**: Use Vite's dev server proxy to forward `/api` requests to the backend.
- **Reason**: Avoid CORS issues during development; simpler configuration.
- **Impact**: Frontend makes relative `/api` requests; the `VITE_API_URL` env var is unused.

## 2026-07-03 — ADMIN protection in service layer
- **Decision**: Prevent deletion of ADMIN users and ADMIN role assignments in service layer.
- **Reason**: Ensure at least one ADMIN always exists; prevent accidental lockout.
- **Impact**: Service layer checks role before delete operations; additional frontend guards.

## 2026-07-04 — Create .ai/ documentation folder
- **Decision**: Add `.ai/AGENTS.md`, `PROJECT.md`, `ARCHITECTURE.md`, `MEMORY.md`, `INDEX.md`, `DECISIONS.md`, `TASKS.md`, `CHANGELOG.md` for AI-agent optimization.
- **Reason**: Make the codebase maintainable and efficient for AI coding agents; reduce unnecessary context loading.
- **Impact**: Future AI sessions follow documented workflow; documentation is kept in sync with codebase changes.

## 2026-10-03 — Never destroy history (restrict deletes)
- **Decision**: A worker, customer or printer that has linked records cannot be deleted. Workers are disabled instead; customers and printers are kept. Foreign keys to history use `ON DELETE RESTRICT`; only Customer→Printer and Invoice→InvoiceItem stay `CASCADE`.
- **Reason**: `CASCADE` on `createdBy` meant deleting a worker silently deleted every repair order and invoice they created, including paid invoices.
- **Impact**: Enforced in three layers — `GET /:id/dependencies` for the UI dialog, 409 `HAS_HISTORY` from services, FK restrict in the database. Any linked record, past or present, counts as history.

## 2026-10-03 — Live account check on every request
- **Decision**: `authenticate` reloads the user from the database on each request and uses the stored role.
- **Reason**: Disabling a worker had no effect until their 8-hour token expired; role changes were likewise delayed.
- **Impact**: One indexed query per request (acceptable for an internal tool). Disabled or deleted users get 401 at once.

## 2026-10-03 — Mandatory strong JWT secret
- **Decision**: No fallback secret; the server refuses to start if `JWT_SECRET` is missing, shorter than 32 characters or a known placeholder.
- **Reason**: The real `.env` used the placeholder published in the README, so anyone could forge an admin token.
- **Impact**: New installs must generate a secret (`.env.example` explains how).

## 2026-10-03 — Workers may create customers
- **Decision**: `POST /customers` allows ADMIN and WORKER; update and delete stay ADMIN.
- **Reason**: The repair-order wizard lets reception staff add a new customer, but workers got 403.
- **Impact**: The customers list page still shows its add button to admins only.

## 2026-10-03 — Cancel at any time before delivery
- **Decision**: `CANCELLED` is reachable from every status before `DELIVERED`; the transition map is explicit and identical in backend and frontend.
- **Reason**: Customers can withdraw at any stage. The backend allowed it (even from `ARCHIVED`) while the Kanban only allowed it from `WAITING_CUSTOMER_APPROVAL`.
- **Impact**: Two copies of `STATUS_TRANSITIONS` must stay in sync; comments in each point to the other.

## 2026-10-03 — Advisory lock for document numbers
- **Decision**: Order and invoice numbers are generated inside a transaction holding `pg_advisory_xact_lock` (keys in `utils/numbering.ts`).
- **Reason**: "Latest + 1" without locking made 9 of 10 simultaneous creations fail with 500.
- **Impact**: No schema change, no gaps, no retries; creations of the same document type are serialised (negligible at this scale).
- **Alternatives considered**: retry on unique violation (simple but noisy); counter table (needs schema change and seeding).

## 2026-10-03 — Decimal money
- **Decision**: Invoice amounts are `DECIMAL(12,2)` and the tax rate `DECIMAL(5,2)`. Totals are computed with `Prisma.Decimal`, rounding each line and the tax to cents (ROUND_HALF_UP). The API still returns JSON numbers (`Decimal.prototype.toJSON` override in `prisma/client.ts`).
- **Reason**: Float arithmetic stored values like `68.96549999999999` and unrounded tax, so stored totals could differ from the printed invoice.
- **Impact**: Inputs with more than 2 decimals are rejected; the frontend preview mirrors the server formula.

## 2026-10-03 — Issued invoices are final
- **Decision**: Only `DRAFT` invoices can be deleted or have items, tax or discount changed; issued invoices are cancelled instead.
- **Reason**: Numbers derive from the latest invoice, so deleting the latest issued invoice let the next one reuse its number.
- **Impact**: The delete button is disabled for non-drafts, with an explanatory tooltip.

## 2026-10-03 — Temporary passwords and forced change
- **Decision**: No default passwords. A reset generates a random 10-character password shown once; accounts created or reset by an admin get `mustChangePassword`, enforced by the server (403 `PASSWORD_CHANGE_REQUIRED`) and a dedicated page. All 14 existing accounts (which used `admin123`, `worker123` or `password123`) were flagged.
- **Reason**: Every account used a publicly documented password, and reset silently set `password123` with no confirmation.
- **Impact**: New and reset users must pick their own password at next login. Seed passwords come from env vars or are generated and printed.

## 2026-10-03 — Single architecture document
- **Decision**: `.ai/ARCHITECTURE.md` is the only architecture document; the outdated root `ARCHITECTURE.md` was removed and the README links to it.
- **Reason**: Two diverging copies, both describing the July state of the project.
- **Impact**: Update `.ai/ARCHITECTURE.md` together with any architectural or business-rule change.

## 2026-10-03 — Hosting target: Vercel + Render + Neon; backups delegated to Neon
- **Decision**: Frontend on Vercel (static build, `/api` rewritten to the API), Express API on Render, PostgreSQL on Neon. The in-app backup feature is switched off by default (`BACKUP_FEATURE_ENABLED`) and its Settings section hidden; Neon's backups / point-in-time restore are used instead.
- **Reason**: In-app backups run `docker exec` against a local PostgreSQL container, which does not exist on Render, and Render's free-tier disk is wiped on every deploy, so dump files would be lost.
- **Impact**: The code is kept and can be re-enabled locally (`BACKUP_FEATURE_ENABLED=true`). Re-enabling it in production would need `pg_dump` over `DATABASE_URL` and external file storage (e.g. Cloudflare R2 / S3).

## 2026-10-03 — Login rate limiting
- **Decision**: express-rate-limit with in-memory counters, counting failed responses only: login 5 per IP+username and 20 per IP, change-password 5 per user, per 15 minutes. `trust proxy` set from `TRUST_PROXY` as a hop count.
- **Reason**: Once hosted, nothing stopped unlimited password guessing.
- **Impact**: Normal users are never throttled; a blocked account answers 429 even to the right password. Counters reset on restart and are per instance — move to a shared store (e.g. Redis) if the API ever runs on several instances.
- **Alternatives considered**: account lockout in the database (lets an attacker lock real users out deliberately).

## 2026-10-03 — Neon direct connection (no pooler)
- **Decision**: `DATABASE_URL` uses Neon's direct connection string with `connect_timeout=15`; no `directUrl` / PgBouncer setup.
- **Reason**: The API is one long-running Render instance whose Prisma pool keeps a handful of connections; a pooler mainly helps serverless workloads with many short-lived connections, and with Prisma 5 it needs `pgbouncer=true` plus a second URL for migrations.
- **Impact**: No schema or code change; one variable per environment. The advisory-lock numbering works with either connection type. Revisit if the API is scaled to several instances.

## 2026-10-03 — React 18 instead of the React 19 release candidate
- **Decision**: Frontend on React 18.3 (`react`, `react-dom`, `@types/*`), made by the user while fixing the Vercel install.
- **Reason**: The project was on `19.0.0-rc`; Chakra UI 2 targets React 18, and the code uses no React 19-only feature.
- **Impact**: None functionally (verified in a browser). Moving to React 19 later requires `framer-motion` ≥ 11.18 and a check of Chakra UI 2 compatibility.

## 2026-10-03 — TRUST_PROXY=3 and username-keyed account limit (measured in production)
- **Decision**: `TRUST_PROXY=3` on Render; the per-account login limit is keyed by username only (10 per 15 min); the per-IP limit stays at 20.
- **Reason**: Measured `X-Forwarded-For` chains on the live service: direct = client, Cloudflare, Render LB (socket `::1` = Render's internal proxy); via Vercel = client-claimed value, Vercel egress, Cloudflare, Render LB. Without the setting every request was `::1`, so all users shared one counter. Vercel forwards a client-supplied `X-Forwarded-For`, so no hop count recovers a trustworthy client IP on that path; the address Cloudflare appends (3 hops) cannot be spoofed.
- **Impact**: Direct attackers are limited by their real IP; through Vercel the IP key is Vercel's egress (coarse but unspoofable) and the username limit is the main protection. Trade-off: anyone who knows a username can lock its logins for 15 minutes. The earlier guess `TRUST_PROXY=2` was wrong and was never deployed.

