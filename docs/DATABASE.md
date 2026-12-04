# Database Schema & Design

Database engine: SQLite via Node 24 built-in `node:sqlite` (`DatabaseSync`) with `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL`.

## Entities

### 1. `tenants`
- `id` TEXT PK (`SAHYADRI`)
- `name` TEXT NOT NULL
- `active_plan_id` TEXT NOT NULL REFERENCES `subscription_plans(id)`
- `registered_patients_count` INTEGER NOT NULL DEFAULT 0
- `monthly_appointments_count` INTEGER NOT NULL DEFAULT 0
- `slot_completion_pct` REAL NOT NULL DEFAULT 0
- `encrypted_storage_used_gb` REAL NOT NULL DEFAULT 0
- `created_at` TEXT NOT NULL
- `updated_at` TEXT NOT NULL

### 2. `users`
- `id` TEXT PK (`ADM-0012`)
- `tenant_id` TEXT NOT NULL REFERENCES `tenants(id)`
- `email` TEXT NOT NULL UNIQUE
- `name` TEXT NOT NULL
- `role` TEXT NOT NULL CHECK (`role IN ('TENANT_ADMIN')`)
- `password_hash` TEXT NOT NULL
- `status` TEXT NOT NULL CHECK (`status IN ('ACTIVE', 'DISABLED')`)
- `created_at` TEXT NOT NULL
- `updated_at` TEXT NOT NULL
- Indexes: `idx_users_tenant_id (tenant_id)`

### 3. `subscription_plans`
- `id` TEXT PK (`starter`, `pro`, `enterprise`)
- `name` TEXT NOT NULL
- `price_inr` TEXT NOT NULL
- `billing_cycle` TEXT NOT NULL
- `max_doctors` INTEGER NULL (NULL = unlimited)
- `patient_records_limit` INTEGER NULL (NULL = unlimited)
- `patient_records_label` TEXT NOT NULL
- `storage_gb` INTEGER NOT NULL
- `retention_days` INTEGER NOT NULL
- `renews_on` TEXT NOT NULL
- `summary` TEXT NOT NULL

### 4. `departments`
- `id` TEXT PK (`dept-gen`, etc.)
- `tenant_id` TEXT NOT NULL REFERENCES `tenants(id)`
- `name` TEXT NOT NULL
- `rooms` TEXT NOT NULL
- `verified_doctors_count` INTEGER NOT NULL DEFAULT 0
- `daily_slot_capacity` INTEGER NOT NULL CHECK (`daily_slot_capacity BETWEEN 5 AND 500`)
- `utilization_pct` INTEGER NOT NULL DEFAULT 0
- `head_doctor` TEXT NOT NULL
- `active` INTEGER NOT NULL DEFAULT 1 (boolean 0/1)
- `created_at` TEXT NOT NULL
- `updated_at` TEXT NOT NULL
- Constraints: `UNIQUE (tenant_id, name)`
- Indexes: `idx_departments_tenant_active (tenant_id, active)`

### 5. `department_clinicians`
- `id` TEXT NOT NULL
- `tenant_id` TEXT NOT NULL REFERENCES `tenants(id)`
- `department_id` TEXT NOT NULL REFERENCES `departments(id)` ON DELETE CASCADE
- `name` TEXT NOT NULL
- `mmc_reg` TEXT NOT NULL
- `shift` TEXT NOT NULL
- Primary Key: `(tenant_id, department_id, id)`
- Indexes: `idx_dept_clinicians_dept (tenant_id, department_id)`

### 6. `doctors`
- `id` TEXT NOT NULL (`DOC-1055`)
- `tenant_id` TEXT NOT NULL REFERENCES `tenants(id)`
- `name` TEXT NOT NULL
- `specialty` TEXT NOT NULL
- `department_id` TEXT NOT NULL REFERENCES `departments(id)`
- `mmc_reg` TEXT NOT NULL
- `qualification` TEXT NOT NULL
- `experience_years` INTEGER NOT NULL CHECK (`experience_years BETWEEN 1 AND 60`)
- `submitted_at` TEXT NOT NULL
- `status` TEXT NOT NULL CHECK (`status IN ('Pending', 'Verified', 'ClarificationRequested')`)
- `verified_at` TEXT NULL
- `verified_by` TEXT NULL
- `doc_mmc_certificate` INTEGER NOT NULL DEFAULT 1
- `doc_identity_kyc` INTEGER NOT NULL DEFAULT 1
- `doc_degree_proof` INTEGER NOT NULL DEFAULT 1
- `notes` TEXT NULL
- `created_at` TEXT NOT NULL
- `updated_at` TEXT NOT NULL
- Primary Key: `(tenant_id, id)`
- Constraints: `UNIQUE (tenant_id, mmc_reg)`
- Indexes: `idx_doctors_tenant_status (tenant_id, status)`

### 7. `audit_events` (Append-Only)
- `seq` INTEGER PRIMARY KEY AUTOINCREMENT (monotonic insert order for hash chain)
- `id` TEXT NOT NULL (`AUD-9042`)
- `tenant_id` TEXT NOT NULL REFERENCES `tenants(id)`
- `event_type` TEXT NOT NULL
- `resource_id` TEXT NOT NULL
- `actor_name` TEXT NOT NULL
- `actor_id` TEXT NOT NULL
- `detail_suffix` TEXT NULL
- `category` TEXT NOT NULL CHECK (`category IN ('Clinical', 'Verification', 'Patient', 'Governance', 'Security')`)
- `timestamp` TEXT NOT NULL
- `iso_timestamp` TEXT NOT NULL
- `ip_address` TEXT NOT NULL
- `isolation_status` TEXT NOT NULL CHECK (`isolation_status IN ('Enforced', 'Blocked')`)
- `sha256_hash` TEXT NOT NULL
- `previous_hash` TEXT NOT NULL
- `summary` TEXT NOT NULL
- Constraints: `UNIQUE (tenant_id, id)`
- Indexes: `idx_audit_tenant_seq (tenant_id, seq DESC)`, `idx_audit_tenant_category (tenant_id, category, seq DESC)`

## Soft Deletion & Audit Strategy
- `departments` use `active` flag (`0` = Paused / Onboarding, `1` = Active OPD) rather than destructive deletion so historical doctor/audit references remain intact.
- `audit_events` are strictly append-only; no `UPDATE` or `DELETE` repository methods exist in normal application paths (only `reset-demo` when explicitly enabled).
