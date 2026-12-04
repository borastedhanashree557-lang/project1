import { Router } from 'express';
import { ROLES } from '../constants/index.js';
import { authorizeRoles } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { validateLogin } from '../validators/auth.validator.js';

export function createAuthRoutes({ authController, authenticate, authRateLimiter }) {
  const router = Router();

  router.post('/login', authRateLimiter, validate(validateLogin), authController.login);
  router.get('/me', authenticate, authorizeRoles(ROLES.TENANT_ADMIN), authController.me);
  router.post('/logout', authenticate, authorizeRoles(ROLES.TENANT_ADMIN), authController.logout);

  return router;
}
