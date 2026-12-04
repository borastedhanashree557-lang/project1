import { extractClientIp, sendSuccess } from '../utils/http.js';

/**
 * HTTP handlers for subscription plans and current tenant plan endpoints.
 */
export function createSubscriptionsController(subscriptionsService) {
  return {
    listPlans(_req, res) {
      const plans = subscriptionsService.listPlans();
      sendSuccess(res, plans, 200);
    },

    getCurrent(req, res) {
      const data = subscriptionsService.getCurrentSubscription(req.user.tenantId);
      sendSuccess(res, data, 200);
    },

    updateCurrent(req, res) {
      const result = subscriptionsService.changePlan({
        tenantId: req.user.tenantId,
        planId: req.body.planId,
        actor: req.user,
        ipAddress: extractClientIp(req),
      });
      sendSuccess(res, result, 200);
    },
  };
}
