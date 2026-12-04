/**
 * Data access for tenant clinic overview metrics.
 */
export function createClinicRepository(db) {
  return {
    getTenantOverview(tenantId) {
      const row = db
        .prepare(
          `SELECT id, name, active_plan_id, registered_patients_count,
                  monthly_appointments_count, slot_completion_pct, encrypted_storage_used_gb
           FROM tenants
           WHERE id = ?`
        )
        .get(tenantId);
      if (!row) return null;
      return {
        id: row.id,
        name: row.name,
        activePlanId: row.active_plan_id,
        registeredPatientsCount: row.registered_patients_count,
        monthlyAppointmentsCount: row.monthly_appointments_count,
        slotCompletionPct: row.slot_completion_pct,
        encryptedStorageUsedGb: row.encrypted_storage_used_gb,
      };
    },
  };
}
