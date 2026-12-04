import { extractClientIp, sendSuccess } from '../utils/http.js';

/**
 * HTTP handlers for clinic departments endpoints.
 */
export function createDepartmentsController(departmentsService) {
  return {
    list(req, res) {
      const departments = departmentsService.listDepartments(
        req.user.tenantId,
        req.validatedQuery
      );
      sendSuccess(res, departments, 200);
    },

    create(req, res) {
      const result = departmentsService.createDepartment({
        tenantId: req.user.tenantId,
        input: req.body,
        actor: req.user,
        ipAddress: extractClientIp(req),
      });
      sendSuccess(res, result, 201);
    },

    update(req, res) {
      const result = departmentsService.updateDepartment({
        tenantId: req.user.tenantId,
        departmentId: req.params.id,
        updates: req.body,
        actor: req.user,
        ipAddress: extractClientIp(req),
      });
      sendSuccess(res, result, 200);
    },
  };
}
