# System Architecture

## Overview

```text
React + Vite Frontend (src/)
   │  HTTPS / Vite /api proxy (Authorization: Bearer <JWT>)
   ▼
Express App (backend/src/app.js)
   │  1. Security Headers + CORS + Request ID + Structured Logger
   │  2. Rate Limiter (global + stricter auth limiter)
   │  3. JSON Body Parser (100kb limit)
   ▼
API v1 Routes (backend/src/routes/*.routes.js)
   │  Auth Middleware (JWT verify) → RBAC + Tenant Context → Input Validator
   ▼
Controllers (backend/src/controllers/*.controller.js)
   │  HTTP extraction & standardized JSON responses
   ▼
Services (backend/src/services/*.service.js)
   │  Business rules, transactions, SHA-256 audit chaining
   ▼
Repositories (backend/src/repositories/*.repository.js)
   │  Parameterized SQL queries strictly scoped by tenant_id
   ▼
SQLite Database (node:sqlite DatabaseSync, WAL mode, FK enabled)
```

## Components

- **Frontend:** React SPA (`src/`) communicating with `/api/v1/*` via a typed API client and Vite dev proxy (`vite.config.ts`).
- **API Layer:** Versioned REST endpoints under `/api/v1` with uniform `{ success, data, meta }` and `{ success: false, message, code, errors }` envelopes.
- **Business Logic:** Isolated in `services/` so transactions (e.g., verifying a doctor updates `doctors`, `departments`, `department_clinicians`, and `audit_events` atomically) cannot leave partial state.
- **Database:** Embedded SQLite (`node:sqlite`) stored at `DB_PATH` (default `./data/medicare.sqlite`), with `:memory:` support for fast isolated tests.
- **Authentication:** HS256 JWT tokens + `scrypt` password hashing (`node:crypto`).
- **External Services / Storage / Caching / Queues:** None required for current scope. Report storage (`18.4 GB` metric) and KMS metadata are tracked in tenant plan usage; S3/KMS integration is out of scope until patient clinical upload endpoints are added.
- **Deployment:** Single Node.js 24 backend service (`backend/src/server.js`), health-checked via `GET /api/v1/health`.
