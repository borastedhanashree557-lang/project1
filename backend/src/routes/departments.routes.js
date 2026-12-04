import { Router } from 'express';
import { ROLES } from '../constants/index.js';
import { authorizeRoles } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  validateCreateDepartment,
  validateDepartmentQuery,
  validateUpdateDepartment,
} from '../validators/departments.validator.js';

export function createDepartmentsRoutes({ departmentsController, authenticate }) {
  const router = Router();

  router.use(authenticate, authorizeRoles(ROLES.TENANT_ADMIN));

  router.get('/', validate(validateDepartmentQuery, 'query'), departmentsController.list);
  router.post('/', validate(validateCreateDepartment), departmentsController.create);
  router.patch('/:id', validate(validateUpdateDepartment), departmentsController.update);

  return router;
}
