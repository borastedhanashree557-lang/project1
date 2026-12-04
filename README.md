# MediCare — Hospital Admin & Audit

Multi-tenant clinic administration, doctor credential verification, department OPD capacity management, subscription entitlements, and tamper-resistant SHA-256 hash-chained audit logs.

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4
- **Backend:** Node.js 24 (ESM), Express 4, SQLite (`node:sqlite`), `node:crypto`, `node:test`

## Requirements
- Node.js `>=24.0.0`

## Installation & Environment Setup
1. Install dependencies at the repo root:
   ```bash
   npm install
   ```
2. Configure backend environment:
   ```bash
   cp backend/.env.example backend/.env
   ```

## Running Locally
1. Start the backend API (`http://localhost:4000`):
   ```bash
   cd backend
   npm run dev
   ```
2. Start the frontend (`http://localhost:3000`, proxies `/api` to `4000`):
   ```bash
   npm run dev
   ```

## Testing & Verification
- Backend unit & integration tests:
  ```bash
  cd backend
  npm test
  ```
- Frontend type-check & build:
  ```bash
  npm run lint
  npm run build
  ```

## Project Structure & Documentation
- `backend/` — Layered Express API (`config`, `routes`, `controllers`, `services`, `repositories`, `models`, `middlewares`, `validators`, `utils`, `tests`)
- `src/` — React frontend
- `docs/` — AI context, requirements, architecture, [API_CONTRACT.md](docs/API_CONTRACT.md), database schema, security, and decisions
