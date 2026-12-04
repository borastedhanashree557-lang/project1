import { Router } from 'express';
import { ROLES } from '../constants/index.js';
import { authorizeRoles } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { validateUpdateSubscription } from '../validators/subscriptions.validator.js';

export function createSubscriptionsRoutes({ subscriptionsController, authenticate }) {
  const router = Router();

  router.use(authenticate, authorizeRoles(ROLES.TENANT_ADMIN));

  router.get('/plans', subscriptionsController.listPlans);
  router.get('/current', subscriptionsController.getCurrent);
  router.put(
    '/current',
    validate(validateUpdateSubscription),
    subscriptionsController.updateCurrent
  );

  return router;
}
