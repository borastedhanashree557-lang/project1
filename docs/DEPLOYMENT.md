# Deployment & Operations

## Environment Variables (`backend/.env.example`)

- `NODE_ENV`: `development` | `production` | `test`
- `PORT`: HTTP port (default `4000`)
- `DB_PATH`: SQLite file path (default `./data/medicare.sqlite`, `:memory:` for tests)
- `JWT_SECRET`: HMAC-SHA256 signing secret (required >= 32 chars in production)
- `JWT_EXPIRES_IN_SECONDS`: Token TTL in seconds (default `28800` / 8h)
- `CORS_ORIGINS`: Comma-separated allowed origins (default `http://localhost:3000`)
- `ALLOW_DEMO_RESET`: `true` | `false` (enables `POST /api/v1/clinic/reset-demo`)
- `SEED_ADMIN_EMAIL`: Initial seeded tenant admin email
- `SEED_ADMIN_PASSWORD`: Initial seeded tenant admin password (override in production)

## Commands

### Development
- Backend: `cd backend && npm run dev` (starts Express on `http://localhost:4000`)
- Frontend: `npm run dev` from repo root (starts Vite on `http://localhost:3000`, proxying `/api` to `http://localhost:4000`)

### Production
1. Set production env vars (`NODE_ENV=production`, strong `JWT_SECRET`, `ALLOW_DEMO_RESET=false`, persistent `DB_PATH`).
2. Set the frontend build variable `VITE_API_BASE_URL` to the backend service's public origin (for example, `https://your-backend.onrender.com`) and set backend `CORS_ORIGINS` to include the frontend's public origin. `VITE_API_BASE_URL` is embedded during the build.
3. Build frontend: `npm run build` (outputs `dist/`).
4. Start backend: `cd backend && npm start`.

### Resetting an Existing Admin Password
The seed password is used only when the database is first initialized. To reset an existing admin without deleting clinic data:
1. In the backend service environment, temporarily set `ADMIN_RESET_EMAIL` to the existing admin email and `ADMIN_RESET_PASSWORD` to a new password of 12–128 characters.
2. Open the Render Shell for the backend service and run `npm run admin:reset-password` from the backend root directory.
3. After the command reports success, remove both temporary `ADMIN_RESET_*` variables and redeploy. The password is stored as a scrypt hash; it is never printed.

## Health, Logging & Monitoring
- **Health check:** `GET /api/v1/health` verifies database readiness and returns uptime.
- **Logging:** Structured JSON logs to stdout with `timestamp`, `level`, `requestId`, `method`, `path`, `status`, `durationMs`, and `tenantId` (sensitive fields redacted).
