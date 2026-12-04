import { seedBaselineData, withTransaction } from '../config/database.js';
import { ERROR_CODES } from '../constants/index.js';
import { ForbiddenError, NotFoundError } from '../utils/errors.js';

/**
 * Aggregates clinic governance overview metrics and demo baseline reset.
 */
export function createClinicService({
  db,
  config,
  clinicRepository,
  departmentsRepository,
  doctorsRepository,
  subscriptionsRepository,
}) {
  return {
    getOverview(tenantId) {
      const tenant = clinicRepository.getTenantOverview(tenantId);
      if (!tenant) {
        throw new NotFoundError('Tenant not found.');
      }

      const subscription = subscriptionsRepository.getTenantSubscription(tenantId);
      const verifiedDoctorsCount = departmentsRepository.sumVerifiedDoctors(tenantId);
      const pendingApprovalsCount = doctorsRepository.countPending(tenantId);

      return {
        tenant: {
          id: tenant.id,
          name: tenant.name,
        },
        metrics: {
          verifiedDoctorsCount,
          pendingApprovalsCount,
          registeredPatientsCount: tenant.registeredPatientsCount,
          monthlyAppointmentsCount: tenant.monthlyAppointmentsCount,
          slotCompletionPct: tenant.slotCompletionPct,
          encryptedStorageUsedGb: tenant.encryptedStorageUsedGb,
          crossTenantIsolationPct: 100,
          unauthorizedAttempts: 0,
        },
        activePlan: subscription.plan,
      };
    },

    resetDemo({ tenantId }) {
      if (!config.allowDemoReset) {
        throw new ForbiddenError(
          'Demo state reset is disabled in this environment.',
          ERROR_CODES.DEMO_RESET_DISABLED
        );
      }
      if (tenantId !== 'SAHYADRI') {
        throw new ForbiddenError('Demo baseline reset is only available for the SAHYADRI tenant.');
      }
      seedBaselineData(db, config, { resetTenantData: true });
      return { reset: true };
    },

    checkHealth() {
      return withTransaction(db, () => {
        const row = db.prepare('SELECT 1 AS ok').get();
        return row?.ok === 1;
      });
    },
  };
}
