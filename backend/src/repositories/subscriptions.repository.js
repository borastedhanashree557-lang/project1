function mapPlanRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    priceInr: row.price_inr,
    billingCycle: row.billing_cycle,
    maxDoctors: row.max_doctors,
    patientRecordsLabel: row.patient_records_label,
    storageGb: row.storage_gb,
    retentionDays: row.retention_days,
    renewsOn: row.renews_on,
    summary: row.summary,
  };
}

/**
 * Data access for subscription plans and tenant plan selection.
 */
export function createSubscriptionsRepository(db) {
  return {
    listPlans() {
      return db
        .prepare('SELECT * FROM subscription_plans ORDER BY storage_gb ASC')
        .all()
        .map(mapPlanRow);
    },

    findPlanById(planId) {
      const row = db.prepare('SELECT * FROM subscription_plans WHERE id = ?').get(planId);
      return mapPlanRow(row);
    },

    getTenantSubscription(tenantId) {
      const row = db
        .prepare(
          `SELECT t.id AS tenant_id, t.registered_patients_count, t.encrypted_storage_used_gb,
                  p.*
           FROM tenants t
           JOIN subscription_plans p ON p.id = t.active_plan_id
           WHERE t.id = ?`
        )
        .get(tenantId);
      if (!row) return null;
      return {
        plan: mapPlanRow(row),
        registeredPatientsCount: row.registered_patients_count,
        encryptedStorageUsedGb: row.encrypted_storage_used_gb,
      };
    },

    updateTenantPlan(tenantId, planId) {
      const now = new Date().toISOString();
      db.prepare('UPDATE tenants SET active_plan_id = ?, updated_at = ? WHERE id = ?').run(
        planId,
        now,
        tenantId
      );
      return this.findPlanById(planId);
    },
  };
}
