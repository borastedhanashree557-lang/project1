# Security Specification

- **Authentication:** HS256 JWT signed with `JWT_SECRET` (minimum 32 chars in production; fail-fast on startup if missing in production). Tokens carry `sub`, `email`, `name`, `role`, `tenantId`, `iat`, `exp` (default `8h`).
- **Password Hashing:** `crypto.scryptSync` with per-user 16-byte random salt (`salt:hash` hex) and `crypto.timingSafeEqual` comparison. Never store or return `password` or `passwordHash`.
- **Authorization & Tenant Isolation:**
  - `authenticate` middleware verifies Bearer token signature, expiration, and active user status.
  - `authorizeRoles('TENANT_ADMIN')` enforces RBAC.
  - `tenantId` is taken exclusively from `req.user.tenantId`. Cross-tenant IDs return `404` (never leaking existence of another tenant's records).
- **Security Headers:** Custom `securityHeaders` middleware setting `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Cross-Origin-Resource-Policy: same-origin`, `X-XSS-Protection: 0`, and `Content-Security-Policy` for API responses; `x-powered-by` disabled.
- **CORS:** Explicit allowlist via `CORS_ORIGINS` (default `http://localhost:3000,http://127.0.0.1:3000`).
- **Rate Limiting:**
  - Global API limiter (e.g., 200 req / 15 min per IP).
  - Strict auth login limiter (e.g., 20 req / 15 min per IP) to mitigate credential stuffing.
- **Injection Prevention:** 100% parameterized prepared SQL statements (`stmt.get/all/run`); zero SQL string interpolation.
- **Input & Body Limits:** `express.json({ limit: '100kb' })`; strict schema validation on all `body`, `params`, and `query`.
- **Logging & Error Leakage:** Structured JSON logger redacting `password`, `token`, `authorization`, `secret`; stack traces suppressed in `NODE_ENV=production`.
- **Secrets:** Stored only in `.env` (gitignored); `.env.example` contains placeholders only.
