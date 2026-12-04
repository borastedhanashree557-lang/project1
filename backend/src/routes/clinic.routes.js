import { Router } from 'express';
import { ROLES } from '../constants/index.js';
import { authorizeRoles } from '../middlewares/auth.js';

export function createClinicRoutes({ clinicController, authenticate }) {
  const router = Router();

  router.get('/overview', authenticate, authorizeRoles(ROLES.TENANT_ADMIN), clinicController.overview);
  router.post(
    '/reset-demo',
    authenticate,
    authorizeRoles(ROLES.TENANT_ADMIN),
    clinicController.resetDemo
  );

  return router;
}
