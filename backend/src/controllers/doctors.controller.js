import { extractClientIp, sendSuccess } from '../utils/http.js';

/**
 * HTTP handlers for doctor verification queue endpoints.
 */
export function createDoctorsController(doctorsService) {
  return {
    list(req, res) {
      const doctors = doctorsService.listDoctors(req.user.tenantId, req.validatedQuery);
      sendSuccess(res, doctors, 200);
    },

    getById(req, res) {
      const doctor = doctorsService.getDoctor(req.user.tenantId, req.params.id);
      sendSuccess(res, doctor, 200);
    },

    create(req, res) {
      const result = doctorsService.onboardDoctor({
        tenantId: req.user.tenantId,
        input: req.body,
        actor: req.user,
        ipAddress: extractClientIp(req),
      });
      sendSuccess(res, result, 201);
    },

    verify(req, res) {
      const result = doctorsService.verifyDoctor({
        tenantId: req.user.tenantId,
        doctorId: req.params.id,
        actor: req.user,
        ipAddress: extractClientIp(req),
      });
      sendSuccess(res, result, 200);
    },

    clarification(req, res) {
      const result = doctorsService.requestClarification({
        tenantId: req.user.tenantId,
        doctorId: req.params.id,
        note: req.body.note,
        actor: req.user,
        ipAddress: extractClientIp(req),
      });
      sendSuccess(res, result, 200);
    },
  };
}
