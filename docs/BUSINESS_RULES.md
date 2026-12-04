# Business Rules

All rules below must be enforced in backend services (`backend/src/services/`), never relying solely on frontend checks.

- **BR-001 (Tenant Isolation):** Every domain query and mutation (`doctors`, `departments`, `audit_events`, `tenants`) must scope strictly to `req.user.tenantId` derived from the verified JWT. Client-supplied `tenantId`, `actorId`, or `actorName` are ignored.
- **BR-002 (Admin Authorization):** Only authenticated users with role `TENANT_ADMIN` and status `ACTIVE` may access clinic administration, verification, department, subscription, and audit endpoints.
- **BR-003 (Doctor Verification State Machine):**
  - A doctor profile enters in `Pending` status.
  - Only `Pending` or `ClarificationRequested` doctors can be verified (`POST /doctors/:id/verify`). Attempting to verify an already `Verified` doctor returns `409 Conflict`.
  - A `Verified` doctor cannot be moved back to `ClarificationRequested` (`409 Conflict`).
- **BR-004 (Subscription Doctor Seat Limit):** Verifying a doctor must check the tenant's active `SubscriptionPlan.maxDoctors`. If `maxDoctors !== null` and `currentVerifiedDoctorsCount >= maxDoctors`, verification is blocked with `422 Unprocessable Entity` (`PLAN_SEAT_LIMIT_REACHED`).
- **BR-005 (Department Synchronization on Verification):** Verifying a doctor atomically (inside a single SQLite transaction):
  1. Marks the doctor `Verified` with server-generated `verifiedAt` and `verifiedBy = "${actor.name} (${actor.id})"`.
  2. Activates the assigned department (`active = true`), increments `verifiedDoctorsCount` by `1`, sets `utilizationPct` to `64` if `0`, sets `headDoctor` to the doctor's name if `'Pending onboarding'` or `'Pending assignment'`, and appends the doctor to `leadClinicians` if not already listed.
  3. Appends a `DoctorProfileVerified` audit event.
- **BR-006 (Unique MMC Registration & Department Names per Tenant):** Within a tenant, `mmcReg` must be unique across doctors (`409 Conflict`) and department `name` must be unique (`409 Conflict`).
- **BR-007 (Plan Downgrade Guard):** Switching to a plan whose `maxDoctors` is lower than the tenant's current `verifiedDoctorsCount` is rejected with `422 Unprocessable Entity` (`DOWNGRADE_BLOCKED`).
- **BR-008 (Immutable Hash-Chained Audit Log):** Every state-mutating governance action (`DoctorOnboardingSubmitted`, `DoctorProfileVerified`, `DoctorClarificationRequested`, `DepartmentCreated`, `DepartmentUpdated`, `SubscriptionPlanUpdated`, `AuditLogExported`, `AdminLoggedIn`) must append an `audit_events` record chained to the tenant's latest `sha256Hash`. Audit events cannot be modified or deleted via API.
- **BR-009 (CSV Export Formula-Injection Protection):** Exported CSV cells beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` must be prefixed with `'` before quoting to prevent spreadsheet formula execution.
