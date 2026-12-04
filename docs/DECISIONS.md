# Architecture Decisions

### DEC-001
- **Decision:** Use Node 24 built-in `node:sqlite` (`DatabaseSync`) as the relational database engine.
- **Why:** Neither PostgreSQL nor MongoDB is installed in the local environment, and `node:sqlite` provides ACID transactions, foreign keys, indexes, and zero external dependencies or native compilation.
- **Alternatives considered:** PostgreSQL (`pg`), SQLite via `better-sqlite3`, JSON flat-file storage.
- **Impact:** All SQL is isolated inside `backend/src/repositories/` and scoped explicitly by `tenant_id`, enabling straightforward future migration to PostgreSQL with RLS.
- **Date:** 2026-12-04

### DEC-002
- **Decision:** Place the backend in `backend/` as ESM JavaScript (`"type": "module"`) following Section 18 (`src/config/{database.js,env.js,logger.js}`, `routes/`, `controllers/`, `services/`, `repositories/`, `models/`, `middlewares/`, `validators/`, `utils/`, `constants/`).
- **Why:** Matches the requested production modular layout without colliding with the root Vite frontend build, while using root/backend Express cleanly.
- **Alternatives considered:** Adding `server.ts` at root alongside `src/`.
- **Impact:** Backend has its own `package.json`, `.env.example`, and `tests/` suite, and Vite proxies `/api` to it during development.
- **Date:** 2026-12-04

### DEC-003
- **Decision:** Use stateless HS256 JWT authentication + `scrypt` password hashing via Node's built-in `node:crypto` instead of adding `jsonwebtoken`/`bcrypt` packages.
- **Why:** Minimizes dependency bloat while keeping industry-standard `scrypt` per-user salted hashes (`timingSafeEqual`) and signed JWT claims (`sub`, `tenantId`, `role`, `name`, `exp`).
- **Alternatives considered:** `jsonwebtoken` + `bcryptjs`, server-side sessions in DB.
- **Impact:** Zero extra crypto/JWT dependencies; frontend presents a real login form (with optional quick demo credential fill in dev) and sends `Authorization: Bearer <token>`.
- **Date:** 2026-12-04

### DEC-004
- **Decision:** Compute real SHA-256 hash chains in `audit_events` using `node:crypto` `createHash('sha256')` over canonical event fields + `previousHash`.
- **Why:** The frontend's `useClinicAdminState.ts` used a non-cryptographic FNV-1a toy hash (`generateHash`). Backend must enforce true tamper-resistant cryptographic chaining and expose a chain verification endpoint.
- **Alternatives considered:** Keeping FNV-1a hash.
- **Impact:** Every new audit event chains cryptographically to the previous event's `sha256Hash` for the same tenant (seeded historical rows retain their seed hashes while new events chain from the latest hash).
- **Date:** 2026-12-04

### DEC-005
- **Decision:** Derive `verifiedDoctorsCount` baseline from the sum of `departments.verified_doctors_count` (initially 12 across active departments) plus verified queue increments, preserving the `12` initial verified doctors count displayed on the frontend.
- **Why:** `initialClinicData.ts` seeds 12 already-verified clinicians inside `INITIAL_DEPARTMENTS` and 2 pending doctors in `INITIAL_DOCTORS`; `OverviewPanel` displays `12` initially and increments to `13`, `14`, etc. upon verification.
- **Alternatives considered:** Moving all 12 clinicians into `doctors` table as `Verified` rows (which would clutter the verification queue `All` filter unless excluded).
- **Impact:** Overview metric matches frontend baseline (`12` verified, `2` pending) while still counting verified queue doctors accurately.
- **Date:** 2026-12-04

### DEC-006
- **Decision:** Version all backend routes under `/api/v1/` and configure Vite `server.proxy['/api']` to forward `/api/*` to the backend.
- **Why:** Follows REST API versioning best practices and avoids CORS friction in local dev while still configuring explicit CORS on the backend for cross-origin deployments.
- **Alternatives considered:** Unversioned `/api/*`.
- **Impact:** Clean `/api/v1/*` contract documented in `API_CONTRACT.md`.
- **Date:** 2026-12-04
