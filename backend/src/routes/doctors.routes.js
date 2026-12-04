import { Router } from 'express';
import { ROLES } from '../constants/index.js';
import { authorizeRoles } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  validateClarification,
  validateCreateDoctor,
  validateDoctorQuery,
} from '../validators/doctors.validator.js';

export function createDoctorsRoutes({ doctorsController, authenticate }) {
  const router = Router();

  router.use(authenticate, authorizeRoles(ROLES.TENANT_ADMIN));

  router.get('/', validate(validateDoctorQuery, 'query'), doctorsController.list);
  router.post('/', validate(validateCreateDoctor), doctorsController.create);
  router.get('/:id', doctorsController.getById);
  router.post('/:id/verify', doctorsController.verify);
  router.post('/:id/clarification', validate(validateClarification), doctorsController.clarification);

  return router;
}
