import { PLAN_IDS } from '../constants/index.js';

/**
 * Validates subscription plan switch payload.
 */
export function validateUpdateSubscription(body) {
  const errors = [];
  const planId = typeof body.planId === 'string' ? body.planId.trim() : '';

  if (!PLAN_IDS.includes(planId)) {
    errors.push({
      field: 'planId',
      message: `planId must be one of: ${PLAN_IDS.join(', ')}.`,
    });
  }

  return { data: { planId }, errors };
}
