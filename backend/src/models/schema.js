/**
 * Initializes all relational tables, constraints, and query-driven indexes.
 */
export function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS subscription_plans (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      price_inr TEXT NOT NULL,
      billing_cycle TEXT NOT NULL,
      max_doctors INTEGER NULL,
      patient_records_limit INTEGER NULL,
      patient_records_label TEXT NOT NULL,
      storage_gb INTEGER NOT NULL,
      retention_days INTEGER NOT NULL,
      renews_on TEXT NOT NULL,
      summary TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tenants (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      active_plan_id TEXT NOT NULL REFERENCES subscription_plans(id),
      registered_patients_count INTEGER NOT NULL DEFAULT 0,
      monthly_appointments_count INTEGER NOT NULL DEFAULT 0,
      slot_completion_pct REAL NOT NULL DEFAULT 0,
      encrypted_storage_used_gb REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id),
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('TENANT_ADMIN')),
      password_hash TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('ACTIVE', 'DISABLED')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_users_tenant_id ON users (tenant_id);

    CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id),
      name TEXT NOT NULL,
      rooms TEXT NOT NULL,
      verified_doctors_count INTEGER NOT NULL DEFAULT 0,
      daily_slot_capacity INTEGER NOT NULL CHECK (daily_slot_capacity BETWEEN 5 AND 500),
      utilization_pct INTEGER NOT NULL DEFAULT 0,
      head_doctor TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (tenant_id, name)
    );

    CREATE INDEX IF NOT EXISTS idx_departments_tenant_active ON departments (tenant_id, active);

    CREATE TABLE IF NOT EXISTS department_clinicians (
      id TEXT NOT NULL,
      tenant_id TEXT NOT NULL REFERENCES tenants(id),
      department_id TEXT NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      mmc_reg TEXT NOT NULL,
      shift TEXT NOT NULL,
      PRIMARY KEY (tenant_id, department_id, id)
    );

    CREATE INDEX IF NOT EXISTS idx_dept_clinicians_dept
      ON department_clinicians (tenant_id, department_id);

    CREATE TABLE IF NOT EXISTS doctors (
      id TEXT NOT NULL,
      tenant_id TEXT NOT NULL REFERENCES tenants(id),
      name TEXT NOT NULL,
      specialty TEXT NOT NULL,
      department_id TEXT NOT NULL REFERENCES departments(id),
      mmc_reg TEXT NOT NULL,
      qualification TEXT NOT NULL,
      experience_years INTEGER NOT NULL CHECK (experience_years BETWEEN 1 AND 60),
      submitted_at TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('Pending', 'Verified', 'ClarificationRequested')),
      verified_at TEXT NULL,
      verified_by TEXT NULL,
      doc_mmc_certificate INTEGER NOT NULL DEFAULT 1,
      doc_identity_kyc INTEGER NOT NULL DEFAULT 1,
      doc_degree_proof INTEGER NOT NULL DEFAULT 1,
      notes TEXT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (tenant_id, id),
      UNIQUE (tenant_id, mmc_reg)
    );

    CREATE INDEX IF NOT EXISTS idx_doctors_tenant_status ON doctors (tenant_id, status);

    CREATE TABLE IF NOT EXISTS audit_events (
      seq INTEGER PRIMARY KEY AUTOINCREMENT,
      id TEXT NOT NULL,
      tenant_id TEXT NOT NULL REFERENCES tenants(id),
      event_type TEXT NOT NULL,
      resource_id TEXT NOT NULL,
      actor_name TEXT NOT NULL,
      actor_id TEXT NOT NULL,
      detail_suffix TEXT NULL,
      category TEXT NOT NULL CHECK (category IN ('Clinical', 'Verification', 'Patient', 'Governance', 'Security')),
      timestamp TEXT NOT NULL,
      iso_timestamp TEXT NOT NULL,
      ip_address TEXT NOT NULL,
      isolation_status TEXT NOT NULL CHECK (isolation_status IN ('Enforced', 'Blocked')),
      sha256_hash TEXT NOT NULL,
      previous_hash TEXT NOT NULL,
      summary TEXT NOT NULL,
      UNIQUE (tenant_id, id)
    );

    CREATE INDEX IF NOT EXISTS idx_audit_tenant_seq ON audit_events (tenant_id, seq DESC);
    CREATE INDEX IF NOT EXISTS idx_audit_tenant_category ON audit_events (tenant_id, category, seq DESC);
  `);
}
