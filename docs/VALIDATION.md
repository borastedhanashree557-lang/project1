# Input Validation Rules

All untrusted input (`req.body`, `req.query`, `req.params`) is validated before reaching controllers/services.

- **Auth (`POST /auth/login`):**
  - `email`: required, string, valid email format, max 120 chars, trimmed & lowercased.
  - `password`: required, string, min 6 chars, max 128 chars.
- **Doctor Onboarding (`POST /doctors`):**
  - `name`: required, string, 2–120 chars, normalized with `Dr. ` prefix if absent.
  - `departmentId`: required, string, 2–64 chars; must exist under authenticated tenant.
  - `mmcReg`: required, string, 3–64 chars, normalized (`MMC Reg #<val>` if not starting with `MMC`).
  - `qualification`: optional string, max 160 chars, default `'MBBS, MD'`.
  - `experienceYears`: required integer, `1`–`60`.
- **Doctor Clarification (`POST /doctors/:id/clarification`):**
  - `note`: optional string, max 500 chars; defaults to `'Additional MMC registration document requested.'`.
- **Create Department (`POST /departments`):**
  - `name`: required string, 2–100 chars.
  - `rooms`: required string, 2–80 chars.
  - `dailySlotCapacity`: required integer, `5`–`500`.
  - `headDoctor`: optional string, max 120 chars, default `'Pending assignment'`.
- **Update Department (`PATCH /departments/:id`):**
  - `rooms`: required string, 2–80 chars.
  - `dailySlotCapacity`: required integer, `5`–`500`.
  - `active`: required boolean.
- **Update Subscription (`PUT /subscriptions/current`):**
  - `planId`: required enum `'starter' | 'pro' | 'enterprise'`.
- **Audit Query (`GET /audit-events`):**
  - `category`: optional enum `'All' | 'Clinical' | 'Verification' | 'Patient' | 'Governance' | 'Security'`.
  - `search`: optional string, max 100 chars.
  - `limit`: optional integer `1`–`200` (default `100`).
  - `offset`: optional integer `>= 0` (default `0`).
