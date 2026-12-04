# API Contract (`/api/v1`)

All protected routes require `Authorization: Bearer <token>`. `tenantId`, `actorId`, and `actorName` are always derived from the verified JWT.

---

### `GET /api/v1/health`
- **Auth:** Public
- **Response (`200`):** `{ "success": true, "data": { "status": "ok", "database": "connected", "uptimeSeconds": 12 } }`

---

### `POST /api/v1/auth/login`
- **Auth:** Public (rate-limited)
- **Request:** `{ "email": "string", "password": "string" }`
- **Response (`200`):** `{ "success": true, "data": { "token": "jwt", "user": { "id": "ADM-0012", "name": "Rajendra Sawant", "email": "...", "role": "TENANT_ADMIN", "tenantId": "SAHYADRI", "tenantName": "Sahyadri Care Clinic" } } }`
- **Errors:** `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`, `429 RATE_LIMITED`

### `GET /api/v1/auth/me`
- **Auth:** `TENANT_ADMIN`
- **Response (`200`):** `{ "success": true, "data": { "user": { ... } } }`

### `POST /api/v1/auth/logout`
- **Auth:** `TENANT_ADMIN`
- **Response (`200`):** `{ "success": true, "data": { "loggedOut": true } }`

---

### `GET /api/v1/clinic/overview`
- **Auth:** `TENANT_ADMIN`
- **Response (`200`):**
  `{ "success": true, "data": { "tenant": { "id": "SAHYADRI", "name": "Sahyadri Care Clinic" }, "metrics": { "verifiedDoctorsCount": 12, "pendingApprovalsCount": 2, "registeredPatientsCount": 1482, "monthlyAppointmentsCount": 640, "slotCompletionPct": 98.4, "encryptedStorageUsedGb": 18.4, "crossTenantIsolationPct": 100, "unauthorizedAttempts": 0 }, "activePlan": { ...SubscriptionPlan } } }`

### `POST /api/v1/clinic/reset-demo`
- **Auth:** `TENANT_ADMIN` (enabled only when `ALLOW_DEMO_RESET=true`)
- **Response (`200`):** `{ "success": true, "data": { "reset": true } }`
- **Errors:** `403 DEMO_RESET_DISABLED`

---

### `GET /api/v1/doctors`
- **Auth:** `TENANT_ADMIN`
- **Query:** `?status=all|pending|Verified|Pending|ClarificationRequested`
- **Response (`200`):** `{ "success": true, "data": [ DoctorProfile ] }`

### `GET /api/v1/doctors/:id`
- **Auth:** `TENANT_ADMIN`
- **Response (`200`):** `{ "success": true, "data": DoctorProfile }`
- **Errors:** `404 NOT_FOUND`

### `POST /api/v1/doctors`
- **Auth:** `TENANT_ADMIN`
- **Request:** `{ "name": "string", "departmentId": "string", "mmcReg": "string", "qualification": "string?", "experienceYears": "number" }`
- **Response (`201`):** `{ "success": true, "data": DoctorProfile }`
- **Errors:** `400 VALIDATION_ERROR`, `404 DEPARTMENT_NOT_FOUND`, `409 DUPLICATE_MMC_REG`

### `POST /api/v1/doctors/:id/verify`
- **Auth:** `TENANT_ADMIN`
- **Response (`200`):** `{ "success": true, "data": { "doctor": DoctorProfile, "department": Department, "auditEvent": AuditEvent } }`
- **Errors:** `404 NOT_FOUND`, `409 ALREADY_VERIFIED`, `422 PLAN_SEAT_LIMIT_REACHED`

### `POST /api/v1/doctors/:id/clarification`
- **Auth:** `TENANT_ADMIN`
- **Request:** `{ "note": "string?" }`
- **Response (`200`):** `{ "success": true, "data": { "doctor": DoctorProfile, "auditEvent": AuditEvent } }`
- **Errors:** `404 NOT_FOUND`, `409 ALREADY_VERIFIED`

---

### `GET /api/v1/departments`
- **Auth:** `TENANT_ADMIN`
- **Query:** `?search=...&status=all|active|pending`
- **Response (`200`):** `{ "success": true, "data": [ Department ] }`

### `POST /api/v1/departments`
- **Auth:** `TENANT_ADMIN`
- **Request:** `{ "name": "string", "rooms": "string", "dailySlotCapacity": "number (5..500)", "headDoctor": "string?" }`
- **Response (`201`):** `{ "success": true, "data": { "department": Department, "auditEvent": AuditEvent } }`
- **Errors:** `400 VALIDATION_ERROR`, `409 DUPLICATE_DEPARTMENT`

### `PATCH /api/v1/departments/:id`
- **Auth:** `TENANT_ADMIN`
- **Request:** `{ "rooms": "string", "dailySlotCapacity": "number (5..500)", "active": "boolean" }`
- **Response (`200`):** `{ "success": true, "data": { "department": Department, "auditEvent": AuditEvent } }`
- **Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`

---

### `GET /api/v1/subscriptions/plans`
- **Auth:** `TENANT_ADMIN`
- **Response (`200`):** `{ "success": true, "data": [ SubscriptionPlan ] }`

### `GET /api/v1/subscriptions/current`
- **Auth:** `TENANT_ADMIN`
- **Response (`200`):** `{ "success": true, "data": { "activePlan": SubscriptionPlan, "usage": { "verifiedDoctorsCount": 12, "registeredPatientsCount": 1482, "encryptedStorageUsedGb": 18.4 } } }`

### `PUT /api/v1/subscriptions/current`
- **Auth:** `TENANT_ADMIN`
- **Request:** `{ "planId": "starter" | "pro" | "enterprise" }`
- **Response (`200`):** `{ "success": true, "data": { "activePlan": SubscriptionPlan, "auditEvent": AuditEvent } }`
- **Errors:** `400 VALIDATION_ERROR`, `404 PLAN_NOT_FOUND`, `422 DOWNGRADE_BLOCKED`

---

### `GET /api/v1/audit-events`
- **Auth:** `TENANT_ADMIN`
- **Query:** `?category=All|Clinical|Verification|Patient|Governance|Security&search=...&limit=50&offset=0`
- **Response (`200`):** `{ "success": true, "data": [ AuditEvent ], "meta": { "total": 5, "limit": 50, "offset": 0 } }`

### `GET /api/v1/audit-events/verify-chain`
- **Auth:** `TENANT_ADMIN`
- **Response (`200`):** `{ "success": true, "data": { "valid": true, "checkedCount": 5, "brokenEventId": null } }`

### `GET /api/v1/audit-events/export`
- **Auth:** `TENANT_ADMIN`
- **Query:** `?category=...&search=...`
- **Response (`200`):** `text/csv` attachment (`sahyadri-audit-log-YYYY-MM-DD.csv`), also logs an `AuditLogExported` event.
