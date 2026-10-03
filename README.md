# Printer Repair Management System

A full-stack web application for managing printer repair operations. Built with React, Node.js, Express, Prisma, and PostgreSQL.

For the architecture, business rules and API reference, see [.ai/ARCHITECTURE.md](.ai/ARCHITECTURE.md).

## Tech Stack

### Frontend
- React 18
- Vite
- TypeScript
- Chakra UI (v3)
- React Router v7
- TanStack Query
- React Hook Form
- Zod
- Axios

### Backend
- Node.js
- Express
- TypeScript
- Prisma ORM
- PostgreSQL
- JWT Authentication
- bcrypt
- Helmet
- CORS
- Morgan

## Prerequisites

- Node.js >= 18
- PostgreSQL >= 14
- npm or yarn

## Environment Variables

### Backend (`backend/.env`)

```env
PORT=3001
NODE_ENV=development
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/printer_repair
JWT_SECRET=   # required: 32+ random chars, see backend/.env.example
JWT_EXPIRES_IN=8h
CORS_ORIGIN=http://localhost:5173
```

### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://localhost:3001/api
```

## Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd printer-repair
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Install frontend dependencies

```bash
cd frontend
npm install
```

### 4. Configure environment variables

```bash
cd backend
cp .env.example .env
# Edit .env with your database credentials and JWT secret
```

### 5. Run Prisma migration

```bash
cd backend
npx prisma migrate dev --name init
```

### 6. Seed the database

```bash
cd backend
npm run seed
```

This creates the `admin` user (and demo workers). Their initial passwords are taken from
`SEED_ADMIN_PASSWORD` / `SEED_WORKER_PASSWORD` if set, otherwise generated randomly and
**printed once** in the seed output. Every seeded account must change its password at first login.

## Run the application

### Start the backend

```bash
cd backend
npm run dev
```

The backend will start on http://localhost:3001.

### Start the frontend

```bash
cd frontend
npm run dev
```

The frontend will start on http://localhost:5173.

## Passwords

- There are no default passwords. Initial passwords come from the seed output (see above).
- When an admin creates an account or resets a password, a temporary password is shown once
  and the user must choose their own at next login; until then the API only allows changing it.

## Deployment (Vercel + Render + Neon)

| Part | Platform | Settings |
|---|---|---|
| Database | Neon | Create a project; copy the **direct** connection string (not the pooler) and append `&connect_timeout=15` |
| API | Render (Web Service) | Root directory `backend` · Build `npm ci && npx prisma generate && npm run build` · Start `npx prisma migrate deploy && npm start` |
| Frontend | Vercel | Root directory `frontend` · framework, build and output come from `frontend/vercel.json` |

First admin on the new database (run locally, with the Neon URL only in this terminal session):

```powershell
cd backend
$env:DATABASE_URL = "<Neon direct connection string>"
npx prisma migrate deploy      # creates the tables
npm run create-admin           # prints a temporary password once (ADMIN_USERNAME / ADMIN_FULLNAME optional)
Remove-Item Env:DATABASE_URL   # back to the local database
```

Never run `npm run seed` against the production database.

Render environment variables: `NODE_ENV=production`, `DATABASE_URL` (Neon), `JWT_SECRET` (new, ≥ 32 random
characters — not the local one), `TRUST_PROXY=3` (Cloudflare → Render load balancer → Render proxy; measured), `BACKUP_FEATURE_ENABLED=false`.

The Render service URL (`https://printer-repair-0k8w.onrender.com`) is set in `frontend/vercel.json`; update it
there if the service is ever recreated. The browser only talks to the
Vercel domain; `/api/*` is forwarded to Render, so no CORS configuration is needed.

## Project Structure

```
printer-repair/
├── backend/
│   ├── src/
│   │   ├── config/         # Configuration
│   │   ├── controllers/    # Route handlers
│   │   ├── middleware/      # Express middleware
│   │   ├── prisma/         # Prisma schema, client, seed
│   │   ├── repositories/   # Data access layer
│   │   ├── routes/         # Express routes
│   │   ├── services/       # Business logic
│   │   ├── types/          # TypeScript types
│   │   ├── utils/          # Utilities and errors
│   │   └── validators/     # Zod validation schemas
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── context/        # React context providers
│   │   ├── hooks/          # Custom React hooks
│   │   ├── layouts/        # Page layouts
│   │   ├── pages/          # Page components
│   │   ├── routes/         # Router configuration
│   │   ├── services/       # API service layer
│   │   ├── theme/          # Chakra UI theme
│   │   ├── types/          # TypeScript types
│   │   └── utils/          # Utility functions
│   └── package.json
└── README.md
```
