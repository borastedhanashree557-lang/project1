# Project Context

- **Project name:** MediCare — Hospital Admin & Audit
- **Project purpose:** Multi-tenant clinic administration & governance backend supporting doctor credential verification, department OPD capacity management, subscription entitlements, and tamper-resistant SHA-256 hash-chained audit logs.
- **Target users:** Clinic Tenant Administrators (e.g., `Rajendra Sawant`, `ADM-0012` at `Sahyadri Care Clinic`, tenant `SAHYADRI`).
- **Core modules:**
  1. Health & System Status
  2. Authentication & Tenant Identity (`auth`)
  3. Clinic Overview & Demo Baseline (`clinic`)
  4. Doctor Onboarding & Credential Verification (`doctors`)
  5. Department & OPD Capacity Management (`departments`)
  6. Subscription Plans & Entitlements (`subscriptions`)
  7. Tamper-Resistant Security Audit Trail (`audit`)
- **Technology stack:**
  - Frontend: React 19, Vite 8, Tailwind CSS v4, TypeScript
  - Backend: Node.js 24 (ESM), Express 4 (`backend/`), `node:sqlite` (`DatabaseSync`), `node:crypto`, `node:test`
- **Backend architecture:** Layered REST API (`Routes → Controllers → Services → Repositories → SQLite`) with centralized middleware (security headers, CORS, rate limiting, JWT auth, RBAC, tenant scoping, validation, error handling).
- **Database:** Embedded relational SQLite via Node 24 built-in `node:sqlite` with strict `tenant_id` scoping on every tenant-owned query.
- **Authentication strategy:** Stateless HS256 JWT Bearer tokens signed with `JWT_SECRET` and `scrypt` per-user salted password hashes.
- **Authorization strategy:** Role-based access control (`TENANT_ADMIN`) + strict tenant isolation derived exclusively from verified JWT claims (`req.user.tenantId`), never trusting client-supplied `tenantId` or `actorId`.
- **Important integrations:** Optional Gemini AI SDK (`@google/genai`) reserved for future server-side usage; none invoked in current admin scope.
- **Current implementation status:** Frontend exists in `src/` (previously `localStorage`-only); `/docs` context initialized; backend implementation starting incrementally.
- **Current development phase:** Phase 1 — Context Setup & Backend Architecture.
- **Important constraints:**
  - No external PRD or architecture diagram file was supplied; requirements are derived from `metadata.json` and `src/` with assumptions logged in `DECISIONS.md`.
  - No external database server (`psql` / `mongod`) is installed locally; SQLite via `node:sqlite` enables zero-dependency local/production-ready SQL persistence.
  - Preserve frontend TypeScript data shapes in `src/types/clinic.ts`.
