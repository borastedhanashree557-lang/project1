import { Router } from 'express';
import { ROLES } from '../constants/index.js';
import { authorizeRoles } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { validateAuditQuery } from '../validators/audit.validator.js';

export function createAuditRoutes({ auditController, authenticate }) {
  const router = Router();

  router.use(authenticate, authorizeRoles(ROLES.TENANT_ADMIN));

  router.get('/', validate(validateAuditQuery, 'query'), auditController.list);
  router.get('/verify-chain', auditController.verifyChain);
  router.get('/export', validate(validateAuditQuery, 'query'), auditController.exportCsv);

  return router;
}
