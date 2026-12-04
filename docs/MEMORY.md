# PROJECT MEMORY

## Current State
- Current backend status: Implemented and verified (`backend/`)
- Current module: Verification & memory initialization
- Current implementation phase: Complete (all known requirements implemented)

## Completed
- `/docs` context system (14 docs)
- Backend scaffold (`backend/src/config/{env,logger,database}.js`, `models/{schema,seedData}.js`, `utils/`, `constants/`)
- Security & core middlewares (`securityHeaders`, `cors`, `rateLimiter`, `requestLogger`, `auth`, `validate`, `errorHandler`)
- Auth module (`POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `POST /api/v1/auth/logout`)
- Clinic overview & demo reset (`GET /api/v1/clinic/overview`, `POST /api/v1/clinic/reset-demo`, `GET /api/v1/health`)
- Doctors verification queue (`GET/POST /api/v1/doctors`, `GET /api/v1/doctors/:id`, `POST /verify`, `POST /clarification`)
- Departments & OPD capacity (`GET/POST /api/v1/departments`, `PATCH /api/v1/departments/:id`)
- Subscriptions & entitlements (`GET /api/v1/subscriptions/plans`, `GET/PUT /api/v1/subscriptions/current`)
- Audit trail (`GET /api/v1/audit-events`, `GET /verify-chain`, `GET /export`)
- Frontend integration (`src/services/apiClient.ts`, `src/components/LoginScreen.tsx`, `src/hooks/useClinicAdminState.ts`, `vite.config.ts` proxy)

## In Progress
- None.

## Important Decisions
- `DEC-001`: Node 24 built-in `node:sqlite` (`DatabaseSync`) with explicit `tenant_id` scoping.
- `DEC-002`: Backend in `backend/` as ESM JS (`"type": "module"`).
- `DEC-003`: HS256 JWT + salted `scrypt` via `node:crypto`.
- `DEC-004`: Server-side SHA-256 hash chaining in `audit_events`.
- `DEC-005`: `verifiedDoctorsCount` computed from `SUM(departments.verified_doctors_count)` (baseline 12).
- `DEC-006`: `/api/v1` REST prefix + Vite `/api` dev proxy.

## Important Constraints
- `tenantId`, `actorId`, and `actorName` must always be derived from verified JWT claims.
- `audit_events` are append-only; no update or delete endpoints.
- Production startup fails fast if `JWT_SECRET` < 32 chars.

## Known Issues
- None.

## Next Actions
- Ready for production deployment or future module expansion (e.g., patient records / S3 uploads).

## Important Files
- `backend/src/app.js`: Express app composition and DI wiring
- `backend/src/config/database.js`: SQLite schema initialization, WAL setup, transactions, and seed data
- `backend/src/services/doctors.service.js`: Atomic verification, seat-limit checks, department sync, audit logging
- `backend/src/repositories/audit.repository.js`: Append-only SHA-256 hash-chained audit persistence
- `src/services/apiClient.ts`: Frontend typed REST client
