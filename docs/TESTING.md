# Testing Strategy

Tests use Node.js 24's built-in `node:test` and `node:assert/strict` with isolated in-memory SQLite (`DB_PATH=:memory:`) per test suite.

## Layers Covered

1. **Unit Tests (`backend/tests/unit/`):**
   - `crypto.test.js`: `scrypt` password hashing & verification, HS256 JWT sign/verify/expiration/tamper rejection, SHA-256 audit hash chaining & tamper detection, CSV formula-injection escaping.
   - `validators.test.js`: Request validation edge cases (invalid email, out-of-range slot capacity, invalid plan enum).
2. **Integration Tests (`backend/tests/integration/`):**
   - Full HTTP tests against real Express app + in-memory SQLite (`fetch` against ephemeral port `0`).
   - **Authentication & Authorization:** Login success/failure, protected route rejection (`401`), forged/expired token rejection, cross-tenant isolation (`404` on foreign tenant resource IDs).
   - **Doctor Verification & Business Rules:** Onboarding, duplicate MMC conflict (`409`), atomic verification updating department `verifiedDoctorsCount`, `leadClinicians`, `active`, and `audit_events`, already-verified guard (`409`), clarification hold flow, plan seat limit enforcement (`422`).
   - **Departments:** Filtering, duplicate name (`409`), capacity update (`PATCH`) + audit logging.
   - **Subscriptions & Audit Chain:** Plan switch, downgrade block (`422`), audit search/category filtering, `verify-chain` integrity check, CSV export + `AuditLogExported` event.

## Running Tests

```bash
cd backend
npm test
```
