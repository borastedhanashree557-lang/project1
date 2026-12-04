# Changelog

## [2026-12-04]

### Added
- Created `/docs/MEMORY.md` working memory checkpoint and `/docs` AI context system (`CONTEXT.md`, `REQUIREMENTS.md`, `ARCHITECTURE.md`, `API_CONTRACT.md`, `DATABASE.md`, `DECISIONS.md`, `BUSINESS_RULES.md`, `SECURITY.md`, `ERROR_HANDLING.md`, `VALIDATION.md`, `TESTING.md`, `DEPLOYMENT.md`, `CHANGELOG.md`, `TODO.md`).
- Implemented modular Node.js 24 + Express + SQLite (`node:sqlite`) backend under `backend/` (`config`, `constants`, `models`, `utils`, `middlewares`, `validators`, `repositories`, `services`, `controllers`, `routes`, `app.js`, `server.js`).
- Added unit and HTTP integration test suite in `backend/tests/` (including validation, malformed JSON, 404, disabled demo reset, and plan seat-cap checks).
- Added frontend API client (`src/services/apiClient.ts`), `LoginScreen.tsx`, and Vite `/api` proxy.

### Changed
- Migrated `src/hooks/useClinicAdminState.ts`, `App.tsx`, `TopNavHeader.tsx`, `OverviewPanel.tsx`, `AuditPlanPanel.tsx`, and `Modals.tsx` from `localStorage` state to backend `/api/v1/*` endpoints.

### Fixed
- Replaced client-side FNV-1a toy hash with server-side cryptographic SHA-256 hash chaining and chain verification.

### Breaking changes
- Frontend now requires authentication against `POST /api/v1/auth/login` before accessing clinic administration views.
