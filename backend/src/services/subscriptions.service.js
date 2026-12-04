import { withTransaction } from '../config/database.js';
import { ERROR_CODES } from '../constants/index.js';
import { NotFoundError, UnprocessableError } from '../utils/errors.js';

/**
 * Manages subscription plans, entitlement usage, and plan transitions.
 */
export function createSubscriptionsService({
  db,
  subscriptionsRepository,
  departmentsRepository,
  auditRepository,
}) {
  return {
    listPlans() {
      return subscriptionsRepository.listPlans();
    },

    getCurrentSubscription(tenantId) {
      const current = subscriptionsRepository.getTenantSubscription(tenantId);
      if (!current) {
        throw new NotFoundError('Tenant subscription not found.');
      }

      const verifiedDoctorsCount = departmentsRepository.sumVerifiedDoctors(tenantId);
      return {
        activePlan: current.plan,
        usage: {
          verifiedDoctorsCount,
          registeredPatientsCount: current.registeredPatientsCount,
          encryptedStorageUsedGb: current.encryptedStorageUsedGb,
        },
      };
    },

    changePlan({ tenantId, planId, actor, ipAddress }) {
      return withTransaction(db, () => {
        const targetPlan = subscriptionsRepository.findPlanById(planId);
        if (!targetPlan) {
          throw new NotFoundError(`Plan "${planId}" not found.`, ERROR_CODES.PLAN_NOT_FOUND);
        }

        const current = subscriptionsRepository.getTenantSubscription(tenantId);
        if (!current) {
          throw new NotFoundError('Tenant subscription not found.');
        }

        if (current.plan.id === targetPlan.id) {
          return { activePlan: current.plan, auditEvent: null };
        }

        const verifiedDoctorsCount = departmentsRepository.sumVerifiedDoctors(tenantId);
        if (targetPlan.maxDoctors !== null && verifiedDoctorsCount > targetPlan.maxDoctors) {
          throw new UnprocessableError(
            `Cannot switch to ${targetPlan.name}: tenant currently has ${verifiedDoctorsCount} verified doctors (plan limit is ${targetPlan.maxDoctors}).`,
            ERROR_CODES.DOWNGRADE_BLOCKED
          );
        }

        const activePlan = subscriptionsRepository.updateTenantPlan(tenantId, targetPlan.id);

        const auditEvent = auditRepository.appendEvent({
          tenantId,
          eventType: 'SubscriptionPlanUpdated',
          resourceId: `PLAN-${activePlan.id.toUpperCase()}`,
          actorName: actor.name,
          actorId: actor.id,
          detailSuffix: activePlan.name,
          category: 'Governance',
          ipAddress,
          summary: `Tenant subscription updated to ${activePlan.name} (${activePlan.priceInr}/${activePlan.billingCycle}). Entitlements synchronized immediately.`,
        });

        return { activePlan, auditEvent };
      });
    },
  };
}
