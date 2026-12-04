import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { ROLES } from '../constants/index.js';
import { computeAuditEventHash, hashPassword } from '../utils/crypto.js';
import { initSchema } from '../models/schema.js';
import {
  SEED_AUDIT_EVENTS_CHRONOLOGICAL,
  SEED_DEPARTMENTS,
  SEED_DOCTORS,
  SEED_PLANS,
  SEED_TENANT,
} from '../models/seedData.js';

/**
 * Executes a callback inside an ACID SQLite transaction.
 */
export function withTransaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore rollback failure when transaction is already aborted
    }
    throw error;
  }
}

/**
 * Seeds baseline plans, tenant, admin user, departments, doctors, and hash-chained audit events.
 */
export function seedBaselineData(db, config, { resetTenantData = false } = {}) {
  const now = new Date().toISOString();

  withTransaction(db, () => {
    const upsertPlan = db.prepare(`
      INSERT INTO subscription_plans (
        id, name, price_inr, billing_cycle, max_doctors, patient_records_limit,
        patient_records_label, storage_gb, retention_days, renews_on, summary
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        price_inr = excluded.price_inr,
        billing_cycle = excluded.billing_cycle,
        max_doctors = excluded.max_doctors,
        patient_records_limit = excluded.patient_records_limit,
        patient_records_label = excluded.patient_records_label,
        storage_gb = excluded.storage_gb,
        retention_days = excluded.retention_days,
        renews_on = excluded.renews_on,
        summary = excluded.summary
    `);

    for (const plan of SEED_PLANS) {
      upsertPlan.run(
        plan.id,
        plan.name,
        plan.priceInr,
        plan.billingCycle,
        plan.maxDoctors,
        plan.patientRecordsLimit,
        plan.patientRecordsLabel,
        plan.storageGb,
        plan.retentionDays,
        plan.renewsOn,
        plan.summary
      );
    }

    const existingTenant = db.prepare('SELECT id FROM tenants WHERE id = ?').get(SEED_TENANT.id);
    if (existingTenant && !resetTenantData) {
      return;
    }

    if (resetTenantData && existingTenant) {
      db.prepare('DELETE FROM audit_events WHERE tenant_id = ?').run(SEED_TENANT.id);
      db.prepare('DELETE FROM doctors WHERE tenant_id = ?').run(SEED_TENANT.id);
      db.prepare('DELETE FROM department_clinicians WHERE tenant_id = ?').run(SEED_TENANT.id);
      db.prepare('DELETE FROM departments WHERE tenant_id = ?').run(SEED_TENANT.id);
      db.prepare(
        `UPDATE tenants
         SET active_plan_id = ?, registered_patients_count = ?, monthly_appointments_count = ?,
             slot_completion_pct = ?, encrypted_storage_used_gb = ?, updated_at = ?
         WHERE id = ?`
      ).run(
        SEED_TENANT.activePlanId,
        SEED_TENANT.registeredPatientsCount,
        SEED_TENANT.monthlyAppointmentsCount,
        SEED_TENANT.slotCompletionPct,
        SEED_TENANT.encryptedStorageUsedGb,
        now,
        SEED_TENANT.id
      );
    } else {
      db.prepare(`
        INSERT INTO tenants (
          id, name, active_plan_id, registered_patients_count, monthly_appointments_count,
          slot_completion_pct, encrypted_storage_used_gb, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        SEED_TENANT.id,
        SEED_TENANT.name,
        SEED_TENANT.activePlanId,
        SEED_TENANT.registeredPatientsCount,
        SEED_TENANT.monthlyAppointmentsCount,
        SEED_TENANT.slotCompletionPct,
        SEED_TENANT.encryptedStorageUsedGb,
        now,
        now
      );
    }

    const existingUser = db.prepare('SELECT id FROM users WHERE id = ?').get('ADM-0012');
    if (!existingUser && config.seedAdminPassword) {
      db.prepare(`
        INSERT INTO users (id, tenant_id, email, name, role, password_hash, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        'ADM-0012',
        SEED_TENANT.id,
        config.seedAdminEmail,
        'Rajendra Sawant',
        ROLES.TENANT_ADMIN,
        hashPassword(config.seedAdminPassword),
        'ACTIVE',
        now,
        now
      );
    }

    const insertDept = db.prepare(`
      INSERT INTO departments (
        id, tenant_id, name, rooms, verified_doctors_count, daily_slot_capacity,
        utilization_pct, head_doctor, active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertClinician = db.prepare(`
      INSERT INTO department_clinicians (id, tenant_id, department_id, name, mmc_reg, shift)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    for (const dept of SEED_DEPARTMENTS) {
      insertDept.run(
        dept.id,
        SEED_TENANT.id,
        dept.name,
        dept.rooms,
        dept.verifiedDoctorsCount,
        dept.dailySlotCapacity,
        dept.utilizationPct,
        dept.headDoctor,
        dept.active ? 1 : 0,
        now,
        now
      );
      for (const clinician of dept.leadClinicians) {
        insertClinician.run(
          clinician.id,
          SEED_TENANT.id,
          dept.id,
          clinician.name,
          clinician.mmcReg,
          clinician.shift
        );
      }
    }

    const insertDoctor = db.prepare(`
      INSERT INTO doctors (
        id, tenant_id, name, specialty, department_id, mmc_reg, qualification,
        experience_years, submitted_at, status, verified_at, verified_by,
        doc_mmc_certificate, doc_identity_kyc, doc_degree_proof, notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const doc of SEED_DOCTORS) {
      insertDoctor.run(
        doc.id,
        SEED_TENANT.id,
        doc.name,
        doc.specialty,
        doc.departmentId,
        doc.mmcReg,
        doc.qualification,
        doc.experienceYears,
        doc.submittedAt,
        doc.status,
        null,
        null,
        doc.documents.mmcCertificate ? 1 : 0,
        doc.documents.identityKyc ? 1 : 0,
        doc.documents.degreeProof ? 1 : 0,
        doc.notes ?? null,
        now,
        now
      );
    }

    const insertAudit = db.prepare(`
      INSERT INTO audit_events (
        id, tenant_id, event_type, resource_id, actor_name, actor_id, detail_suffix,
        category, timestamp, iso_timestamp, ip_address, isolation_status,
        sha256_hash, previous_hash, summary
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    let previousHash = '0'.repeat(64);
    for (const ev of SEED_AUDIT_EVENTS_CHRONOLOGICAL) {
      const sha256Hash = computeAuditEventHash({
        id: ev.id,
        tenantId: ev.tenantId,
        eventType: ev.eventType,
        resourceId: ev.resourceId,
        actorId: ev.actorId,
        category: ev.category,
        isoTimestamp: ev.isoTimestamp,
        summary: ev.summary,
        previousHash,
      });

      insertAudit.run(
        ev.id,
        ev.tenantId,
        ev.eventType,
        ev.resourceId,
        ev.actorName,
        ev.actorId,
        ev.detailSuffix ?? null,
        ev.category,
        ev.timestamp,
        ev.isoTimestamp,
        ev.ipAddress,
        ev.isolationStatus,
        sha256Hash,
        previousHash,
        ev.summary
      );
      previousHash = sha256Hash;
    }
  });
}

/**
 * Opens the SQLite database, ensures schema + seed baseline, and returns the handle.
 */
export function createDatabase(config) {
  if (config.dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });
  }

  const db = new DatabaseSync(config.dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  if (config.dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  initSchema(db);
  seedBaselineData(db, config);

  return db;
}
